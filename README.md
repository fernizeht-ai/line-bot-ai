# Nong Gusto LINE Bot

LINE webhook bot built with Next.js 14 App Router, TypeScript, the official LINE Bot SDK, and the Google Gen AI SDK.

## Setup

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and set all four values.
4. Run `npm run dev` for local development or `npm run build` for a production check.

Set the LINE webhook URL to:

`https://YOUR_DOMAIN/api/line-webhook`

The Google Sheet must be published or otherwise accessible through the CSV URL supplied in `SHEET_CSV_URL`.

## Environment variables

- `LINE_CHANNEL_SECRET`: LINE Messaging API channel secret.
- `LINE_CHANNEL_ACCESS_TOKEN`: LINE Messaging API channel access token.
- `GOOGLE_API_KEY`: Gemini API key.
- `SHEET_CSV_URL`: Google Sheet CSV export URL.

## Monday attendance messages

On Mondays in the `Asia/Bangkok` timezone, an exact message of `เข้า` or `ไม่เข้า` receives a hardcoded acknowledgement without calling Google Sheet or Gemini.
