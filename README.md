# Retell AI — Cold Call Campaign Manager

An AI-powered outbound cold call system built on [Retell AI](https://www.retellai.com). Upload a list of leads, fire a campaign, and watch the AI agent call each prospect, run your script, handle objections, and log the results automatically to Google Sheets.

## What it does

- **Bulk campaigns** — upload a CSV of leads, hit Start, and the AI dials every number
- **AI agent** — runs a professional cold call script with 8 built-in objection rebuttals
- **Auto-logging** — every call result (transcript, disposition, duration, recording) is appended to Google Sheets via webhook
- **Live dashboard** — stats cards, lead uploader, campaign controls, and a real-time call log that polls every 30 seconds

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript) |
| AI Calling | Retell AI SDK (`retell-sdk`) |
| Result logging | Google Sheets API (`googleapis`) |
| CSV parsing | PapaParse |
| UI | shadcn/ui + Tailwind CSS v4 |
| Deployment | Vercel |

## Project structure

```
retell-ai-demo/
├── app/
│   ├── api/
│   │   ├── start-call/route.ts   # trigger a single outbound call
│   │   ├── bulk-calls/route.ts   # trigger a batch campaign (up to 50 leads)
│   │   ├── webhook/route.ts      # Retell call_ended → Google Sheets
│   │   └── calls/route.ts        # fetch call log from Sheets for dashboard
│   └── dashboard/page.tsx        # main UI
├── lib/
│   ├── types.ts                  # shared TypeScript interfaces
│   ├── prompt.ts                 # cold call system prompt + rebuttals
│   ├── retell.ts                 # Retell client, disposition extractor, webhook verifier
│   └── sheets.ts                 # Google Sheets append/fetch via service account
└── components/
    ├── StatsCards.tsx             # KPI summary (total, interested, callbacks, avg duration)
    ├── LeadUploader.tsx           # drag-and-drop CSV with preview
    ├── CampaignControls.tsx       # start campaign, status, error report
    └── CallLogTable.tsx           # results table with disposition badges + recording links
```

## Setup

### 1. Clone and install

```bash
git clone <repo-url>
cd retell-ai-demo
npm install
```

### 2. Configure environment variables

```bash
cp .env.local.example .env.local
```

Open `.env.local` and fill in all six values (see sections below).

### 3. Retell AI setup

1. Sign up at [app.retellai.com](https://app.retellai.com) — you get $10 free credit (~73 min of calls)
2. **API Key** — Settings → API Keys → copy your key → `RETELL_API_KEY`
3. **Create LLM** — LLMs → "+ Create LLM" → paste the system prompt from `lib/prompt.ts` → Save → copy the LLM ID
4. **Create Agent** — Agents → "+ Create Agent" → select your LLM → pick a voice → Save → copy the Agent ID → `RETELL_AGENT_ID`
5. **Buy a number** — Phone Numbers → "+" → Buy → assign your agent to it → `RETELL_FROM_NUMBER`

### 4. Google Sheets setup

1. Create a Google Sheet — copy the Sheet ID from its URL → `GOOGLE_SHEET_ID`
2. [Google Cloud Console](https://console.cloud.google.com) → Create Project → Enable Sheets API
3. IAM → Service Accounts → Create → download JSON key
4. Copy `client_email` → `GOOGLE_SERVICE_ACCOUNT_EMAIL`
5. Copy `private_key` (the full block including `-----BEGIN...-----`) → `GOOGLE_PRIVATE_KEY`
6. Share your Google Sheet with the service account email (Editor access)

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — it redirects to `/dashboard`.

To test a single call:

```bash
curl -X POST http://localhost:3000/api/start-call \
  -H "Content-Type: application/json" \
  -d '{
    "to_number": "+1YOUR_NUMBER",
    "prospect_name": "John Smith",
    "company_name": "Acme Corp",
    "industry": "technology"
  }'
```

### 6. Deploy to Vercel

Vercel gives you a public HTTPS URL — required for Retell webhooks.

```bash
npx vercel --prod
```

Then:
1. Add all `.env.local` values as Vercel Environment Variables
2. Go to Retell dashboard → your Agent → Webhook URL → set it to `https://your-app.vercel.app/api/webhook`

## CSV format

The lead uploader accepts CSV files with these columns:

| Column | Required | Example |
|---|---|---|
| `name` | Yes | John Smith |
| `phone` | Yes | +12125550101 |
| `company` | Yes | Acme Corp |
| `industry` | Yes | technology |
| `email` | No | john@acme.com |

Click **"Download sample CSV"** in the dashboard for a ready-to-use template.

## How calls work

```
Dashboard → POST /api/bulk-calls
  → loops leads, calls Retell POST /v2/create-phone-call per lead
  → Retell dials the prospect
  → AI agent runs the script, handles objections
  → call ends

Retell → POST /api/webhook (call_ended event)
  → verifies HMAC signature
  → extracts disposition from transcript (INTERESTED / NOT_INTERESTED / CALLBACK / VOICEMAIL / NO_ANSWER)
  → appends row to Google Sheets

Dashboard polls /api/calls every 30s → fetches Sheets data → updates table
```

## Disposition logic

The AI agent ends every call by saying one of five keywords, which the webhook extracts from the transcript:

| Keyword | Meaning |
|---|---|
| `INTERESTED` | Prospect wants a demo or is engaged |
| `NOT_INTERESTED` | Definitively not a fit |
| `CALLBACK` | Agreed to a specific callback time |
| `VOICEMAIL` | Reached voicemail |
| `NO_ANSWER` | Nobody picked up |

## Environment variables reference

| Variable | Where to find it |
|---|---|
| `RETELL_API_KEY` | Retell dashboard → Settings → API Keys |
| `RETELL_AGENT_ID` | Retell dashboard → Agents → your agent page URL |
| `RETELL_FROM_NUMBER` | Retell dashboard → Phone Numbers (E.164 format) |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Google Cloud → Service Account JSON → `client_email` |
| `GOOGLE_PRIVATE_KEY` | Google Cloud → Service Account JSON → `private_key` |
| `GOOGLE_SHEET_ID` | Google Sheets URL → `…/spreadsheets/d/SHEET_ID/edit` |
