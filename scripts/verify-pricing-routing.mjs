#!/usr/bin/env node
import assert from 'node:assert/strict';
import { calculateQuote } from '../worker/pricing.ts';

const cfg = {
  minAmount: 7000,
  businessSurcharge: 500,
  installmentFee: 0,
  afsTiers: [],
  courtFees: [],
  creditors: [],
};
const LP = 'https://secure.lawpay.com/pages/fullmanfirm/operating';

const tests = [
  {
    name: '1. $6,999 lawsuit served 10 days ago -> CSD $199',
    intake: { debtCollectorAction: 'Sent me a new lawsuit (Summons)', debtAmount: 6999, debtType: 'PERSONAL', additionalInfo: 'Served 10 days ago' },
    check: (q) => {
      assert.equal(q.qualified, true);
      assert.equal(q.serviceCode, 'CSD_199');
      assert.equal(q.totalFee, 199);
      assert.equal(q.isSelfRepresented, true);
      assert.equal(q.savingsBonusApplies, false);
    },
  },
  {
    name: '2. $6,000 lawsuit served 31 days ago -> explicitly declined (no AFS workaround)',
    intake: { debtCollectorAction: 'Sent me a new lawsuit (Summons)', debtAmount: 6000, debtType: 'PERSONAL', additionalInfo: 'Served 31 days ago' },
    check: (q) => {
      assert.equal(q.qualified, false);
      assert.equal(q.status, 'declined');
      assert.equal(q.serviceCode, 'DECLINED_CSD_LATE');
      assert.equal(q.totalFee, 0);
      assert.equal(q.lawpayUrl, null);
    },
  },
  {
    name: '3. $6,000 lawsuit served exactly 30 days ago -> staff confirmation (no auto CSD)',
    intake: { debtCollectorAction: 'Sent me a new lawsuit (Summons)', debtAmount: 6000, debtType: 'PERSONAL', additionalInfo: 'Served exactly 30 days ago' },
    check: (q) => {
      assert.equal(q.qualified, false);
      assert.equal(q.status, 'manual_review');
      assert.equal(q.serviceCode, 'CSD_BOUNDARY_30');
      assert.equal(q.lawpayUrl, null);
    },
  },
  {
    name: '4. $7,000 lawsuit served 10 days ago -> Standard AFS $1,295',
    intake: { debtCollectorAction: 'Sent me a new lawsuit (Summons)', debtAmount: 7000, debtType: 'PERSONAL', additionalInfo: 'Served 10 days ago' },
    check: (q) => {
      assert.equal(q.qualified, true);
      assert.equal(q.serviceCode, 'AFS');
      assert.equal(q.totalFee, 1295);
      assert.equal(q.savingsBonusApplies, false);
    },
  },
  {
    name: '5. $6,000 judgment, wages garnished (knew about lawsuit) -> CSD/COE $299',
    intake: { debtCollectorAction: 'Garnishing my paycheck (Wage Garnishment)', debtAmount: 6000, debtType: 'PERSONAL', priorNotice: 'yes' },
    check: (q) => {
      assert.equal(q.qualified, true);
      assert.equal(q.serviceCode, 'CSD_COE_299');
      assert.equal(q.totalFee, 299);
      assert.equal(q.isSelfRepresented, true);
    },
  },
  {
    name: '6. $18,000 pre-litigation business debt -> ANDS $1,495 + 15% SB',
    intake: { debtCollectorAction: 'Receiving collection phone calls or letters', debtAmount: 18000, debtType: 'Business (LLC, Corp, Trust)' },
    check: (q) => {
      assert.equal(q.qualified, true);
      assert.equal(q.serviceCode, 'ANDS');
      assert.equal(q.totalFee, 1495);
      assert.equal(q.businessSurcharge, 0);
      assert.equal(q.savingsBonusApplies, true);
      assert.equal(q.savingsBonusPct, 15);
    },
  },
  {
    name: '7. $18,000 pre-litigation personal debt -> declined standalone settlement',
    intake: { debtCollectorAction: 'Receiving collection phone calls or letters', debtAmount: 18000, debtType: 'PERSONAL' },
    check: (q) => {
      assert.equal(q.qualified, false);
      assert.equal(q.status, 'declined');
      assert.equal(q.serviceCode, 'DECLINED_PRELIT_PERSONAL');
      assert.equal(q.lawpayUrl, null);
    },
  },
  {
    name: '8. $12,000 business lawsuit -> Business AFS $1,995 ($1,495 + $500)',
    intake: { debtCollectorAction: 'Sent me a new lawsuit (Summons)', debtAmount: 12000, debtType: 'Business (LLC, Corp, Trust)', additionalInfo: 'Served last week' },
    check: (q) => {
      assert.equal(q.qualified, true);
      assert.equal(q.serviceCode, 'BIZ_AFS');
      assert.equal(q.totalFee, 1995);
      assert.equal(q.businessSurcharge, 500);
    },
  },
  {
    name: '9. Judgment discovered without prior notice -> M2V attorney review (NO fee quoted)',
    intake: { debtCollectorAction: 'Garnishing my paycheck (Wage Garnishment)', debtAmount: 15000, debtType: 'PERSONAL', additionalInfo: 'Never knew about the lawsuit before judgment' },
    check: (q) => {
      assert.equal(q.qualified, false);
      assert.equal(q.status, 'attorney_review');
      assert.equal(q.serviceCode, 'M2V_REVIEW');
      assert.equal(q.totalFee, 0);
      assert.equal(q.lawpayUrl, null);
    },
  },
  {
    name: '10. $25,000 ANJS balance -> $1,595 flat fee + confirm SB rate',
    intake: { debtCollectorAction: 'Taking money from my bank account (Bank Levy)', debtAmount: 25000, debtType: 'PERSONAL', priorNotice: 'yes' },
    check: (q) => {
      assert.equal(q.qualified, true);
      assert.equal(q.serviceCode, 'ANJS');
      assert.equal(q.totalFee, 1595);
      assert.equal(q.savingsBonusApplies, true);
      assert.equal(q.savingsBonusNeedsConfirm, true);
      assert.equal(q.reviewFlag, 'confirm_25k_sb');
    },
  },
  {
    name: '11. $32,000 ANJS balance -> $1,995 flat fee + 9% SB',
    intake: { debtCollectorAction: 'Put a lien on my property (Abstract of Judgment)', debtAmount: 32000, debtType: 'PERSONAL', priorNotice: 'yes' },
    check: (q) => {
      assert.equal(q.qualified, true);
      assert.equal(q.serviceCode, 'ANJS');
      assert.equal(q.totalFee, 1995);
      assert.equal(q.savingsBonusPct, 9);
    },
  },
  {
    name: '12. $48,000 personal lawsuit -> AFS $3,495',
    intake: { debtCollectorAction: 'Sent me a new lawsuit (Summons)', debtAmount: 48000, debtType: 'PERSONAL', additionalInfo: 'Served 5 days ago' },
    check: (q) => {
      assert.equal(q.qualified, true);
      assert.equal(q.serviceCode, 'AFS');
      assert.equal(q.totalFee, 3495);
    },
  },
  {
    name: '13. $4,500 bank levy (knew about lawsuit) -> Collection Self-Defense COE $299',
    intake: { debtCollectorAction: 'Taking money from my bank account (Bank Levy)', debtAmount: 4500, debtType: 'PERSONAL', priorNotice: 'yes' },
    check: (q) => {
      assert.equal(q.qualified, true);
      assert.equal(q.serviceCode, 'CSD_COE_299');
      assert.equal(q.totalFee, 299);
      assert.equal(q.isSelfRepresented, true);
    },
  },
  {
    name: '14. $4,000 property lien (knew about lawsuit) -> Collection Self-Defense low-balance review (not $1,295 ANJS)',
    intake: { debtCollectorAction: 'Put a lien on my property (Abstract of Judgment)', debtAmount: 4000, debtType: 'PERSONAL', priorNotice: 'yes' },
    check: (q) => {
      assert.equal(q.qualified, false);
      assert.equal(q.status, 'manual_review');
      assert.equal(q.serviceCode, 'CSD_BOUNDARY_30');
      assert.equal(q.isSelfRepresented, true);
    },
  },
  {
    name: '15. Outside California (Texas) -> explicitly declined (OUTSIDE_CA)',
    intake: { debtCollectorAction: 'Sent me a new lawsuit (Summons)', debtAmount: 15000, debtType: 'PERSONAL', lawsuitState: 'Texas' },
    check: (q) => {
      assert.equal(q.qualified, false);
      assert.equal(q.status, 'declined');
      assert.equal(q.serviceCode, 'OUTSIDE_CA');
      assert.equal(q.lawpayUrl, null);
    },
  },
];

let passed = 0;
for (const tc of tests) {
  const quote = calculateQuote(tc.intake, cfg, LP, '123456789');
  tc.check(quote);
  passed++;
  console.log(`PASS: ${tc.name}`);
}
console.log(`\nAll ${passed}/${tests.length} pricing & routing tests PASSED!`);
