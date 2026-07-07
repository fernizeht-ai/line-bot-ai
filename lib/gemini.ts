import { GoogleGenAI } from "@google/genai";

const MAX_TOKENS_FALLBACK =
  "โอ๊ย เรื่องนี้ยาวเกิน สมองน้องกุสโต้เต็มแล้วจ้า ลองถามให้สั้นลงอีกนิดนะ 😏🔥";

function getClient() {
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) throw new Error("GOOGLE_API_KEY is not configured");
  return new GoogleGenAI({ apiKey });
}

export async function askGemini(systemPrompt: string, userMessage: string): Promise<string> {
  const response = await getClient().models.generateContent({
    model: "gemini-3.5-flash",
    contents: userMessage,
    config: {
      systemInstruction: systemPrompt,
      temperature: 1.0,
      maxOutputTokens: 1024,
    },
  });

  const candidate = response.candidates?.[0];
  const finishReason = candidate?.finishReason;
  console.info("Gemini usage", {
    finishReason,
    thoughtsTokenCount: response.usageMetadata?.thoughtsTokenCount,
    candidatesTokenCount: response.usageMetadata?.candidatesTokenCount,
  });

  if (finishReason === "MAX_TOKENS") return MAX_TOKENS_FALLBACK;

  const text = response.text?.trim();
  if (!text) throw new Error("Gemini returned an empty response");
  return text;
}
