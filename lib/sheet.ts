const CACHE_TTL_MS = 60_000;

let cachedCsv: string | null = null;
let cachedAt = 0;
let inFlight: Promise<string> | null = null;

export async function getSheetCsv(): Promise<string> {
  const now = Date.now();
  if (cachedCsv !== null && now - cachedAt < CACHE_TTL_MS) {
    return cachedCsv;
  }

  if (inFlight) return inFlight;

  const url = process.env.SHEET_CSV_URL;
  if (!url) throw new Error("SHEET_CSV_URL is not configured");

  inFlight = fetch(url, { cache: "no-store" })
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`Google Sheet request failed with status ${response.status}`);
      }

      const csv = await response.text();
      if (!csv.trim()) throw new Error("Google Sheet returned an empty CSV");

      cachedCsv = csv;
      cachedAt = Date.now();
      return csv;
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}
