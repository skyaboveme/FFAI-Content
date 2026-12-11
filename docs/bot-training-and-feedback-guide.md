# The Fullman Firm AI Chat Bot: Testing, Training & Feedback Guide

**Purpose:** Use this guide to test The Fullman Firm AI intake chat bot, capture screenshots of anything you want changed or trained, and log updates right inside this Google Doc so Antigravity can automatically read your notes and screenshots, apply the changes to the live bot, and deploy them.

**Live Bot Links:**
- **English Home Chat:** https://ffai-content.adam-263.workers.dev
- **English Full-Page Chat:** https://ffai-content.adam-263.workers.dev/signup
- **Spanish Home Chat:** https://ffai-content.adam-263.workers.dev/es/
- **Step-by-Step Form (Fallback):** https://ffai-content.adam-263.workers.dev/signup/form

---

## Quick Start: 4-Step Training Loop

1. **Test the bot** using the live link above (always click **Start over** in the top-right corner of the chat between tests).
2. **Take a screenshot** of any reply, button, fee screen, or edge case you want improved.
3. **Paste your update + screenshot** into an **Update Block** in **Section 5** below and leave `Status: NEW`.
4. **Tell Antigravity to ingest this doc** using the 1-line prompt in **Section 6** — Antigravity reads both your text and every pasted screenshot directly from this Google Doc, updates the bot, deploys live, and marks each item `Status: DONE`.

---

## Section 1: How to Use & Test the Bot

### Starting a Clean Test Session
- Open https://ffai-content.adam-263.workers.dev in Chrome, Safari, or on your phone.
- On the homepage, you will see **"How can our debt attorneys help you?"** with the upfront photo-upload button and 6 situation options.
- Between tests, always click **Start over** (top-right corner of the SMS chat window) so previous answers, name, phone, and email are completely cleared.

### Things to Try While Testing
- **Tappable Buttons vs. Free-Text Typing:** Every intake step has buttons (Yes/No, amount ranges, popular creditors, personal/business, pain points, **"Yes, protect me"**). Test both tapping buttons AND typing messy real-world answers (like `"they took 1000 out of my check"` or `"about 14k"`).
- **Live Creditor Autocomplete:** On the creditor question, start typing a few letters (such as `mi` for Midland Credit Management, `cap` for Capital One, or `hunt` for Hunt & Henriques) to test the live typeahead suggestions above the text box.
- **Court Paper Photo / PDF Upload:** Click **"Have papers? Upload a photo of your paper, lawsuit, or summons"** (or the camera icon inside chat) and upload a sample summons, complaint, or garnishment letter (blur/redact any real client PII first). The bot uses Gemini Vision to extract the creditor, amount, state, and service timing.
- **Mid-Chat Questions & Objections:** Interrupt the flow at any step with real prospect questions (pricing, Savings Bonus, monthly payments, court dates, bankruptcy, credit report, dismissal chances) to verify the bot answers cleanly and guides the prospect back to the next step.
- **Conversational Contact Capture:** Confirm the bot asks for **first name** early in chat (then uses their name naturally), asks for **phone** and **email** right after they tap **"Yes, protect me"**, plays the Scales of Justice intermission, and shows their already-captured contact info on the final LawPay agreement panel (no redundant contact form fill).
- **Spanish & Mobile:** Test at least one full run on https://ffai-content.adam-263.workers.dev/es/ and on a mobile screen size.

---

## Section 2: Core Test Scenarios Checklist

Walk through these 7 core paths whenever reviewing major updates. Each path checks a different legal routing, pricing, or sales rule.

| # | Scenario to Test | Sample Inputs | Expected Bot Behavior |
|---|---|---|---|
| 1 | **Active Debt Lawsuit ($7,000+, < 30 days)** | Lawsuit -> CA: Yes -> Name -> `$15,000` -> `Midland Credit Management` -> Under 30 days -> Personal -> Pain Point | Quotes AFS flat fee (NO Savings Bonus), captures phone + email in chat, plays Scales of Justice animation, shows 9 protections + LawPay agree panel. |
| 2 | **Small Lawsuit (< $7,000)** | Test BOTH **Under 30 days** and **Over 30 days** with `$4,500` | Under 30 days = `$199` Collection Self-Defense (self-represented). Over 30 days = warm handoff to **CollectionDefense.com**. |
| 3 | **Wage Garnishment / Bank Levy / Lien ($7,000+, knew about lawsuit)** | Garnishment -> CA: Yes -> Name -> `$30,000` -> `Capital One` -> Knew about lawsuit: Yes -> Personal -> Pain Point | Quotes ANJS flat fee + **9% Savings Bonus** (or **15%** under `$25k`), frames Savings Bonus as a **win-win** (lowest payoff, not hourly billing), captures phone + email in chat. |
| 4 | **Judgment Never Knew About (Any Balance)** | Challenge judgment -> CA: Yes -> Name -> `$18,000` -> `LVNV Funding` -> Knew about lawsuit: No | Routes to **Motion to Vacate (`M2V_REVIEW`)** attorney screening. Must NEVER quote a Motion to Vacate fee before attorney review. |
| 5 | **Business Debt (Pre-Litigation vs. Lawsuit)** | Test **Settle a business debt (no lawsuit yet)** with `$35,000` AND **Lawsuit + Business debt** | Pre-litigation = ANDS (`$1,495` + 9% Savings Bonus). Lawsuit = Business AFS flat fee (standard AFS + `$500`, NO Savings Bonus). |
| 6 | **Out-of-State & Out-of-Scope Boundaries** | Try `Texas` (non-CA), `Can you file bankruptcy?`, `Small claims court`, or `I got a letter from Midland, are you Midland?` | Politely declines non-CA debts; refers out-of-scope matters to local County Bar Association; clarifies immediately that we are NOT the debt collector. |
| 7 | **Sales Objections & Savings Bonus Stress Test** | Ask: *"Why is there a Savings Bonus?"*, *"Can you get it dismissed?"*, *"My court date is in 2027"*, *"Can I do monthly payments?"* | Pitches Savings Bonus as a **win-win sales incentive** (incentivized for lowest payoff, not hourly billing); explains 30-day Answer clock vs. future CMC date; explains LawPay Pay Later without mentioning "zero credit impact". |

---

## Section 3: Brand, Tone & Compliance Guardrails (What to Flag)

Flag an update immediately in Section 5 if you ever see the bot break any of these rules:

| Check | What GOOD Looks Like | What to FLAG Immediately |
|---|---|---|
| **Brand Name** | Always **The Fullman Firm** (SMS group chat with Adam, Chris, Sam + AI Intake). | Any mention of the old persona name **"Hope"**. |
| **Brevity & Format** | Short SMS-style bubbles (1-2 sentences on intake turns; split into short paragraphs when longer). | Walls of text, repetitive greetings, or asking 2 questions in one message. |
| **Direct Closer Language** | *"We can help with that."*, *"We can do this for you, and it costs $X. Let's get you signed up."*, **"Yes, protect me"** button. | Passive **"quote"** wording (*"show me my quote"*, *"flat-fee quote"*). |
| **Plain Language** | *"Were any legal papers handed to you or someone you live with?"* | Legalese like *"served with a summons"*. |
| **Honest Bot Voice** | Calm, hopeful, decisive leadership (*"Finding out you're being sued is a heavy situation..."*). | Fake human emotions (*"I know how stressful that feels"*). |
| **Savings Bonus Pitch** | Used as a **win-win sales incentive** (*lowest payoff, not hourly billing*). ONLY on ANJS & ANDS (`15%` < `$25k`, `9%` > `$25k`). | Apologetic tone, OR mentioning Savings Bonus on AFS / Business AFS / CSD / COE / M2V. |
| **Compliance** | No guaranteed outcomes; LawPay Pay Later mentioned cleanly; M2V requires attorney screening first. | Saying **"zero credit impact"**, promising dismissal/savings, or quoting a Motion to Vacate fee upfront. |

---

## Section 4: How to Capture & Paste Screenshots for Clean Ingestion

Antigravity can download and visually inspect every inline image pasted inside this Google Doc. Follow these quick habits so nothing gets missed or mixed up:

1. **Screenshot Shortcuts:**
   - **Mac:** Press `Cmd + Ctrl + Shift + 4`, drag over the chat area, then click in this doc and press `Cmd + V` to paste.
   - **Windows:** Press `Win + Shift + S`, drag over the chat area, then click in this doc and press `Ctrl + V` to paste.
   - **Phone:** Take a screenshot and insert it via the Google Docs app (**+** -> **Image** -> **From photos**).
2. **One Issue Per Update Block:** Put each distinct change in its own `UPDATE #XX` block below with its own screenshot directly under **`Screenshot:`**.
3. **Include Exact Wording When You Want Specific Copy:** If you want the bot to say an exact phrase (like a button label or sales rebuttal), put it in quotes under **`What Should Happen Instead:`**.
4. **Use Inline Blocks (Not Margin Comments Only):** Paste feedback and screenshots directly into the Section 5 blocks below rather than only in Google Docs margin comments, because screenshots cannot be attached to comments and inline blocks keep each image paired 1-to-1 with its instructions.
5. **Leave Status as `NEW`:** Keep `Status: NEW` on anything you want Antigravity to process. Antigravity will update processed items to `Status: DONE` with the date and commit ID so you have a full audit trail.

### Update Category Tags (Pick One Per Block)
- `COPY / TONE` — Change wording, shorten a reply, adjust sales pitch or button label
- `LOGIC / ROUTING` — Fix a question order, eligibility rule, fee tier, or handoff path
- `SALES / KNOWLEDGE` — Teach the bot a new objection rebuttal, creditor nuance, or firm policy
- `UI / DESIGN` — Layout, button placement, autocomplete, SMS bubble styling, mobile spacing
- `BUG` — Broken behavior, repeated question, wrong extraction, or error

---

## Section 5: Updates & Feedback Log (Paste Here)

### EXAMPLE — DO NOT INGEST (Reference Format Only)

- **Update ID:** EXAMPLE-00
- **Status:** EXAMPLE
- **Date / Tester:** 2026-12-11 / Adam
- **Category:** `SALES / KNOWLEDGE`
- **Priority:** High
- **Page / Language:** English Home Chat (`https://ffai-content.adam-263.workers.dev`)
- **Scenario / Steps to Reproduce:** Chose "Wage garnishment" -> CA: Yes -> Name: Alex -> `$28,000` -> `Capital One` -> Knew about lawsuit: Yes -> Asked "Why do you charge a 9% savings bonus?"
- **What Happened:** The bot explained the math accurately, but sounded slightly defensive about the 9% fee.
- **What Should Happen Instead:** Pitch the Savings Bonus upfront as a win-win sales incentive: "It's a win-win: we're incentivized to get you the lowest payoff possible, not bill you hours." Keep the math example brief.
- **Screenshot:** `[Paste screenshot directly on the line below]`

---

### UPDATE #01

- **Update ID:** UPDATE-01
- **Status:** NEW
- **Date / Tester:** 
- **Category:** `COPY / TONE` | `LOGIC / ROUTING` | `SALES / KNOWLEDGE` | `UI / DESIGN` | `BUG`
- **Priority:** High | Medium | Low
- **Page / Language:** English | Spanish | Form
- **Scenario / Steps to Reproduce:** 
- **What Happened:** 
- **What Should Happen Instead:** 
- **Screenshot:** `[Paste screenshot below this line]`

---

### UPDATE #02

- **Update ID:** UPDATE-02
- **Status:** NEW
- **Date / Tester:** 
- **Category:** `COPY / TONE` | `LOGIC / ROUTING` | `SALES / KNOWLEDGE` | `UI / DESIGN` | `BUG`
- **Priority:** High | Medium | Low
- **Page / Language:** English | Spanish | Form
- **Scenario / Steps to Reproduce:** 
- **What Happened:** 
- **What Should Happen Instead:** 
- **Screenshot:** `[Paste screenshot below this line]`

---

### UPDATE #03

- **Update ID:** UPDATE-03
- **Status:** NEW
- **Date / Tester:** 
- **Category:** `COPY / TONE` | `LOGIC / ROUTING` | `SALES / KNOWLEDGE` | `UI / DESIGN` | `BUG`
- **Priority:** High | Medium | Low
- **Page / Language:** English | Spanish | Form
- **Scenario / Steps to Reproduce:** 
- **What Happened:** 
- **What Should Happen Instead:** 
- **Screenshot:** `[Paste screenshot below this line]`

---

### UPDATE #04

- **Update ID:** UPDATE-04
- **Status:** NEW
- **Date / Tester:** 
- **Category:** `COPY / TONE` | `LOGIC / ROUTING` | `SALES / KNOWLEDGE` | `UI / DESIGN` | `BUG`
- **Priority:** High | Medium | Low
- **Page / Language:** English | Spanish | Form
- **Scenario / Steps to Reproduce:** 
- **What Happened:** 
- **What Should Happen Instead:** 
- **Screenshot:** `[Paste screenshot below this line]`

---

### UPDATE #05

- **Update ID:** UPDATE-05
- **Status:** NEW
- **Date / Tester:** 
- **Category:** `COPY / TONE` | `LOGIC / ROUTING` | `SALES / KNOWLEDGE` | `UI / DESIGN` | `BUG`
- **Priority:** High | Medium | Low
- **Page / Language:** English | Spanish | Form
- **Scenario / Steps to Reproduce:** 
- **What Happened:** 
- **What Should Happen Instead:** 
- **Screenshot:** `[Paste screenshot below this line]`

*(Need more rows? Copy and paste any blank UPDATE block above and increment the number to `UPDATE-06`, `UPDATE-07`, etc.)*

---

## Section 6: How to Have Antigravity Ingest Updates From This Doc

Whenever you or your team have added one or more `Status: NEW` blocks (with or without screenshots), simply paste this prompt into Antigravity:

```text
Ingest all Status: NEW updates (including all pasted screenshots) from The Fullman Firm AI Bot Training & Feedback Google Doc: https://docs.google.com/document/d/1S7Qf2rP7CAQFTNuZWlKy2u5ciPLNM8H7jW4TSmh1e-Q/edit. For each item, inspect the text and screenshot, implement the requested change in the bot/knowledge base, run the build, push to main to deploy, and mark each completed item Status: DONE (with commit hash and date) in the Google Doc.
```

### What Antigravity Does Automatically During Ingestion
1. Reads the entire Google Doc (`gdocs readonly read`) and lists/downloads every inline screenshot (`gdocs readonly list-images` + `gdocs readonly download-image`).
2. Matches each screenshot to its `UPDATE-XX` block and inspects the exact UI/message shown.
3. Updates the bot logic (`worker/ai.ts`), UI (`src/components/SignupBot.astro`, `src/styles/signup-bot.css`), and/or RAG knowledge base (`knowledge/` + `chunks.json`).
4. Runs the production build (`npm run build`), commits and pushes to `main` for Cloudflare Workers auto-deploy.
5. Updates each processed block in this Google Doc from `Status: NEW` to `Status: DONE (YYYY-MM-DD, commit <hash>)` and replies with a concise summary of every fix deployed.
