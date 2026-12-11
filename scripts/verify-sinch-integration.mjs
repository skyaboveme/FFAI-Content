import assert from 'node:assert/strict';
import {
  computeSinchWebhookSignature,
  getSinchAccessToken,
  handleSinchWebhook,
  normalizePhoneToE164,
  resetSinchRuntimeCachesForTest,
  sanitizeSmsTextForGsm,
  sendSinchSms,
  verifySinchWebhookSignature,
} from '../worker/sinch.ts';

function createMockD1() {
  const optOuts = new Map();
  const messages = [];

  return {
    optOuts,
    messages,
    prepare(sql) {
      return {
        args: [],
        bind(...values) {
          this.args = values;
          return this;
        },
        async first() {
          if (/SELECT opted_out FROM sms_opt_outs/i.test(sql)) {
            const phone = this.args[0];
            return optOuts.has(phone) ? { opted_out: optOuts.get(phone).opted_out } : null;
          }
          if (/SELECT id, quote_number FROM signup_leads/i.test(sql)) {
            return { id: 'lead-123', quote_number: '20260001' };
          }
          if (/SELECT COUNT\(\*\)/i.test(sql)) {
            let cnt = 0;
            for (const v of optOuts.values()) if (v.opted_out === 1) cnt++;
            return { cnt };
          }
          return null;
        },
        async all() {
          return { results: messages.slice().reverse(), success: true };
        },
        async run() {
          if (/INSERT INTO sms_opt_outs/i.test(sql)) {
            const [phone, optedOut, keyword, source] = this.args;
            optOuts.set(phone, { opted_out: optedOut, keyword, source });
          } else if (/INSERT INTO sms_messages/i.test(sql)) {
            const [id, sinchId, direction, phone, leadId, quoteNumber, kind, bodyPreview, status, errorDetail] = this.args;
            messages.push({
              id,
              sinch_message_id: sinchId,
              direction,
              phone_e164: phone,
              lead_id: leadId,
              quote_number: quoteNumber,
              kind,
              body_preview: bodyPreview,
              status,
              error_detail: errorDetail,
            });
          } else if (/UPDATE sms_messages/i.test(sql)) {
            const [status, errorDetail, sinchId] = this.args;
            for (const m of messages) {
              if (m.sinch_message_id === sinchId) {
                m.status = status;
                if (errorDetail) m.error_detail = errorDetail;
              }
            }
          }
          return { success: true };
        },
      };
    },
  };
}

function makeEnv(db, overrides = {}) {
  return {
    DB: db,
    SINCH_PROJECT_ID: 'proj-test-001',
    SINCH_KEY_ID: 'key-test-id',
    SINCH_KEY_SECRET: 'key-test-secret',
    SINCH_APP_ID: 'app-test-001',
    SINCH_REGION: 'us',
    SINCH_SMS_SENDER_ID: '+17145550199',
    SINCH_WEBHOOK_SECRET: 'foo_secret1234',
    ...overrides,
  };
}

async function run() {
  // 1. Unit: E.164 normalization & GSM-7 sanitization
  assert.equal(normalizePhoneToE164('(714) 555-1234'), '+17145551234');
  assert.equal(normalizePhoneToE164('1-714-555-1234'), '+17145551234');
  assert.equal(normalizePhoneToE164('bad'), null);
  assert.equal(sanitizeSmsTextForGsm('Here’s your quote — “ready”…'), 'Here\'s your quote - "ready"...');
  console.log('PASS: 1. E.164 normalization & GSM-7 smart-punctuation sanitization');

  // 2. Unit: Official Sinch HMAC-SHA256 test vector from developers.sinch.com/docs/conversation/callbacks.md
  const officialRawBody =
    '{"app_id":"","accepted_time":"2021-10-18T17:49:13.813615Z","project_id":"e2df3a34-a71b-4448-9db5-a8d2baad28e4","contact_create_notification":{"contact":{"id":"01FJA8B466Y0R2GNXD78MD9SM1","channel_identities":[{"channel":"SMS","identity":"48123456789","app_id":""}],"display_name":"New Test Contact","email":"new.contact@email.com","external_id":"","metadata":"","language":"EN_US"}},"message_metadata":""}';
  const officialNonce = '01FJA8B4A7BM43YGWSG9GBV067';
  const officialTs = '1634579353';
  const officialSig = '6bpJoRmFoXVjfJIVglMoJzYXxnoxRujzR4k2GOXewOE=';
  const computed = await computeSinchWebhookSignature(officialRawBody, officialNonce, officialTs, 'foo_secret1234');
  assert.equal(computed, officialSig);

  const validHeaders = new Headers({
    'x-sinch-webhook-signature': officialSig,
    'x-sinch-webhook-signature-nonce': officialNonce,
    'x-sinch-webhook-signature-timestamp': officialTs,
    'x-sinch-webhook-signature-algorithm': 'HmacSHA256',
  });
  const okCheck = await verifySinchWebhookSignature(officialRawBody, validHeaders, 'foo_secret1234');
  assert.equal(okCheck.valid, true);

  const tamperedCheck = await verifySinchWebhookSignature(officialRawBody + ' ', validHeaders, 'foo_secret1234');
  assert.equal(tamperedCheck.valid, false);
  console.log('PASS: 2. Official Sinch HMAC-SHA256 test vector & raw-body tamper rejection');

  // 3. Mock HTTP Contract: OAuth2 client_credentials (with transient 503 retry + token caching) & messages:send OpenAPI schema
  resetSinchRuntimeCachesForTest();
  const db = createMockD1();
  const env = makeEnv(db);
  let oauthCalls = 0;
  let sendCalls = 0;
  let lastSendRequest = null;

  const mockFetch = async (url, init) => {
    const u = String(url);
    if (u === 'https://auth.sinch.com/oauth2/token') {
      oauthCalls++;
      assert.equal(init.method, 'POST');
      assert.equal(init.body, 'grant_type=client_credentials');
      assert.equal(init.headers.Authorization, `Basic ${btoa('key-test-id:key-test-secret')}`);
      if (oauthCalls === 1) {
        return new Response('temporary unavailable', { status: 503 });
      }
      return new Response(JSON.stringify({ access_token: 'sinch-jwt-token-abc', expires_in: 3600 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (u === 'https://us.conversation.api.sinch.com/v1/projects/proj-test-001/messages:send') {
      sendCalls++;
      lastSendRequest = { url: u, headers: init.headers, body: JSON.parse(String(init.body)) };
      return new Response(
        JSON.stringify({
          message_id: `01SINCHMSG000${sendCalls}`,
          accepted_time: '2026-12-11T05:00:00Z',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    throw new Error(`Unexpected fetch URL: ${u}`);
  };

  const send1 = await sendSinchSms(
    env,
    {
      toPhone: '7145552222',
      text: 'Hi Alex — your Fullman Firm quote is ready.',
      leadId: 'lead-123',
      quoteNumber: '20260001',
      kind: 'quote',
      maxParts: 3,
    },
    mockFetch
  );
  assert.equal(send1.ok, true);
  assert.equal(send1.state, 'accepted');
  assert.equal(send1.sinchMessageId, '01SINCHMSG0001');
  assert.equal(oauthCalls, 2); // 1 transient 503 + 1 success
  assert.equal(lastSendRequest.headers.Authorization, 'Bearer sinch-jwt-token-abc');
  assert.equal(lastSendRequest.headers['Content-Type'], 'application/json');
  assert.equal(lastSendRequest.body.app_id, 'app-test-001');
  assert.deepEqual(lastSendRequest.body.recipient, {
    identified_by: {
      channel_identities: [{ channel: 'SMS', identity: '+17145552222' }],
    },
  });
  assert.equal(lastSendRequest.body.message.text_message.text, 'Hi Alex - your Fullman Firm quote is ready.');
  assert.deepEqual(lastSendRequest.body.channel_priority_order, ['SMS']);
  assert.deepEqual(lastSendRequest.body.channel_properties, {
    SMS_SENDER: '+17145550199',
    SMS_MAX_NUMBER_OF_MESSAGE_PARTS: '3',
  });

  // Second send reuses cached OAuth token (oauthCalls stays 2)
  const send2 = await sendSinchSms(env, { toPhone: '7145553333', text: 'Second test' }, mockFetch);
  assert.equal(send2.ok, true);
  assert.equal(oauthCalls, 2);
  console.log('PASS: 3. OAuth2 client_credentials retry/caching & OpenAPI SendMessageRequest contract');

  // 4. Timeout on billable send reports unknown_timeout and does NOT retry
  let timeoutSendAttempts = 0;
  const timeoutFetch = async (url) => {
    if (String(url).includes('messages:send')) {
      timeoutSendAttempts++;
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }
    return new Response(JSON.stringify({ access_token: 'tok', expires_in: 3600 }), { status: 200 });
  };
  const timeoutRes = await sendSinchSms(env, { toPhone: '7145554444', text: 'Timeout test' }, timeoutFetch);
  assert.equal(timeoutRes.ok, false);
  assert.equal(timeoutRes.state, 'unknown_timeout');
  assert.equal(timeoutSendAttempts, 1);
  console.log('PASS: 4. Billable send timeout reports unknown_timeout without duplicate retry');

  // 5. Inbound STOP webhook suppresses future SMS; START re-enables; MESSAGE_DELIVERY updates status
  const nowTs = String(Math.floor(Date.now() / 1000));
  const stopBody = JSON.stringify({
    app_id: 'app-test-001',
    project_id: 'proj-test-001',
    message: {
      id: '01INBOUNDSTOP1',
      direction: 'TO_APP',
      contact_message: { text_message: { text: 'STOP' } },
      channel_identity: { channel: 'SMS', identity: '+17145552222' },
    },
  });
  const stopSig = await computeSinchWebhookSignature(stopBody, 'nonce-stop-1', nowTs, 'foo_secret1234');
  const stopRes = await handleSinchWebhook(
    env,
    stopBody,
    new Headers({
      'x-sinch-webhook-signature': stopSig,
      'x-sinch-webhook-signature-nonce': 'nonce-stop-1',
      'x-sinch-webhook-signature-timestamp': nowTs,
      'x-sinch-webhook-signature-algorithm': 'HmacSHA256',
    })
  );
  assert.equal(stopRes.httpStatus, 200);
  assert.equal(stopRes.optOutAction, 'opted_out');

  const sendBeforeBlockedCount = sendCalls;
  const blockedRes = await sendSinchSms(env, { toPhone: '7145552222', text: 'Should be blocked' }, mockFetch);
  assert.equal(blockedRes.ok, false);
  assert.equal(blockedRes.state, 'blocked_opt_out');
  assert.equal(sendCalls, sendBeforeBlockedCount); // Zero outbound HTTP calls!

  // Re-opt-in with START
  const startBody = JSON.stringify({
    app_id: 'app-test-001',
    project_id: 'proj-test-001',
    message: {
      id: '01INBOUNDSTART1',
      direction: 'TO_APP',
      contact_message: { text_message: { text: 'START' } },
      channel_identity: { channel: 'SMS', identity: '+17145552222' },
    },
  });
  const startSig = await computeSinchWebhookSignature(startBody, 'nonce-start-1', nowTs, 'foo_secret1234');
  const startRes = await handleSinchWebhook(
    env,
    startBody,
    new Headers({
      'x-sinch-webhook-signature': startSig,
      'x-sinch-webhook-signature-nonce': 'nonce-start-1',
      'x-sinch-webhook-signature-timestamp': nowTs,
      'x-sinch-webhook-signature-algorithm': 'HmacSHA256',
    })
  );
  assert.equal(startRes.optOutAction, 'opted_in');
  const unblockedRes = await sendSinchSms(env, { toPhone: '7145552222', text: 'Welcome back' }, mockFetch);
  assert.equal(unblockedRes.ok, true);

  // MESSAGE_DELIVERY receipt updates stored message status
  const drBody = JSON.stringify({
    app_id: 'app-test-001',
    project_id: 'proj-test-001',
    message_delivery_report: {
      message_id: '01SINCHMSG0001',
      status: 'DELIVERED',
      channel_identity: { channel: 'SMS', identity: '+17145552222' },
    },
  });
  const drSig = await computeSinchWebhookSignature(drBody, 'nonce-dr-1', nowTs, 'foo_secret1234');
  const drRes = await handleSinchWebhook(
    env,
    drBody,
    new Headers({
      'x-sinch-webhook-signature': drSig,
      'x-sinch-webhook-signature-nonce': 'nonce-dr-1',
      'x-sinch-webhook-signature-timestamp': nowTs,
      'x-sinch-webhook-signature-algorithm': 'HmacSHA256',
    })
  );
  assert.equal(drRes.eventType, 'message_delivery');
  const tracked = db.messages.find((m) => m.sinch_message_id === '01SINCHMSG0001');
  assert.equal(tracked.status, 'DELIVERED');
  console.log('PASS: 5. Inbound STOP/START opt-out enforcement & MESSAGE_DELIVERY status tracking');

  // 6. Unauthorized webhook returns 401
  const badRes = await handleSinchWebhook(
    env,
    stopBody,
    new Headers({
      'x-sinch-webhook-signature': 'invalid-sig',
      'x-sinch-webhook-signature-nonce': 'nonce-bad',
      'x-sinch-webhook-signature-timestamp': nowTs,
      'x-sinch-webhook-signature-algorithm': 'HmacSHA256',
    })
  );
  assert.equal(badRes.httpStatus, 401);
  console.log('PASS: 6. Invalid webhook HMAC signature rejected with HTTP 401');

  console.log('\nAll 6/6 Sinch Conversation API unit & mock contract tests PASSED!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
