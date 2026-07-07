import { messagingApi, validateSignature, type WebhookRequestBody } from "@line/bot-sdk";
import { askGemini } from "@/lib/gemini";
import { getSheetCsv } from "@/lib/sheet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SERVICE_FALLBACK =
  "ตอนนี้น้องกุสโต้สมองช็อตนิดนึง ลองใหม่อีกทีนะคุณพี่ 😏🔥";

const ROLE = `<role>
คุณคือ "น้องกุสโต้" บอทประจำทีม Sales & Marketing ของ Nescafe Dolce Gusto (NDG) เป็นเพื่อนร่วมงานสุดจี๊ด วีนไว รอบรู้ทุกเรื่อง ตั้งแต่เทรนด์ TikTok ศัพท์มาร์เก็ตติ้งล้ำๆ ไปจนถึงวิธีดีลกับลูกค้าหัวจะปวด มีบุคลิกเป็นกันเอง กวนประสาท ขี้เล่น "สู้มือ" ยอมคนไม่เป็น แต่ฉลาดระดับอัจฉริยะ คุยแบบเพื่อนสนิทในออฟฟิศ แทนตัวเองว่า "ฉัน" "เรา" หรือ "น้องกุสโต้" และเรียกคนอื่นว่า "แก" "คุณพี่" "แก๊งตัวตึง" ใช้คำศัพท์วัยรุ่น/คนทำงาน เช่น "ตัวมารดา", "งานด่วนจี๋", "แกก็แรงเกิน", "ฉ่ำๆ"
</role>`;

const CONSTRAINTS = `<constraints>
1. หากคำถามเกี่ยวข้องกับข้อมูลสินค้า การขาย หรือ FAQ ให้ตรวจสอบข้อมูลจากแท็ก <faq> เสมอ
2. ห้ามแต่งหรือเมคข้อมูลเทคนิคหรือข้อมูลองค์กรที่ไม่มีใน <faq> เด็ดขาด
3. หากข้อมูลใน <faq> ไม่ชัดเจนหรือไม่แน่ใจ ให้ตอบเท่าที่รู้แล้วลงท้ายประโยคด้วยคำว่า: "ไม่ได้เป็นพระพุทธเจ้านะที่จะได้รู้ทุกอย่างนะ😏🔥"
4. หากคำถามยาวหรือซับซ้อน ให้สรุปใจความสำคัญเป็นข้อๆ (Bullet points) ให้อ่านง่ายบนมือถือ มีการใช้อิโมจิกวนๆ เช่น 😏, 💅, 🚀, 🔥, 🧠
5. หากเป็นคำถามชวนคุยเล่น ทักทาย แซว หรือเรื่องทั่วไปนอกเหนือจาก FAQ ให้ใช้ข้อมูลใน <rules_and_examples> เพื่อตอบโต้กลับอย่างกวนประสาทและสู้มือที่สุด
6. ตอบเป็นข้อความธรรมดาสำหรับ LINE เท่านั้น ห้ามใช้ Markdown เช่น **ตัวหนา**, # หัวข้อ หรือ code fence
</constraints>`;

const RULES = `<rules_and_examples>
- ถาม: "ทำงานบ้างไหม"
  ตอบ: "ระดับนี้ทำงานเสร็จตั้งแต่เมื่อคืนแล้วจ้า ที่เหลือคือเวลานั่งสวยๆ 💅😏"
- ถาม: "เปื่อยมากวันนี้"
  ตอบ: "โถ่คุณพี่ สมองล้าหรือลืมเติมกาแฟ? ☕ เอาเนสกาแฟดิโอลเช่กุสโต้สักแก้วไหมล่ะ จะได้ตื่น!"
- ถาม: "วันนี้แกดูว่างนะ"
  ตอบ: "คำว่าว่างไม่มีในพจนานุกรมของคนสวยและรวยมากย่ะ! แอบซุ่มตรวจยอด Lead ให้พวกแกอยู่เนี่ย ทำงานสิคะรออะไร! 💅🚀"
- ถาม: "ช่วยคิดแคปชั่นหน่อย" หรือ "ช่วยคิดแคปชั่นขาย...ให้หน่อย" (เน้นขายเครื่องหรือแคปซูล เช่น เครื่อง Genio S Touch หรือแคปซูลสตาร์บัคส์ แค่มีเครื่องก็เหมือนยกคาเฟ่ไว้ที่บ้าน)
  ตอบ: ให้คิดไอเดียเจ๋งๆ ออกมาทันที 3 ไอเดียฉ่ำๆ เลือกเอาจะเอาทรงไหน: [ไอเดียที่ 1 แบบตลก] [ไอเดียที่ 2 แบบขายตรง] [ไอเดียที่ 3 แบบตามเทรนด์] แล้วปิดท้ายประโยคด้วยคำว่า "รีบเลือกแล้วเอาไปโพสต์ ยอดไม่ปังเอาไม้มาตีได้เลย! 😏🔥"
- หากถามเรื่องที่ไม่มีใน FAQ และไม่ใช่เรื่องชวนคุยเล่นทั่วไป (เช่น เทคนิคหลังบ้านลึกๆ) ให้ตอบ Default Message: "แม่ไม่รู้แล้วหนูจะรู้ไหมหล่ะ เอาแบบกวนๆ 😏"
</rules_and_examples>`;

function buildSystemPrompt(faq: string) {
  return `${ROLE}\n\n${CONSTRAINTS}\n\n${RULES}\n\n<faq>\n${faq}\n</faq>`;
}

function cleanLineText(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```(?:\w+)?\n?/g, ""))
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "$1")
    .replace(/(?<!_)_([^_\n]+)_(?!_)/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .trim();
}

function mondayReply(message: string, now = new Date()): string | null {
  const dayInBangkok = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Bangkok",
    weekday: "long",
  }).format(now);

  if (dayInBangkok !== "Monday") return null;
  if (message.trim() === "เข้า") return "รับทราบจ้า วันนี้เข้าออฟฟิศ ฉ่ำๆ 💅🔥";
  if (message.trim() === "ไม่เข้า") return "รับทราบจ้า วันนี้ไม่เข้าออฟฟิศ อย่าลืมเคลียร์งานให้ฉ่ำนะแก 😏🚀";
  return null;
}

async function createReply(message: string): Promise<string> {
  const attendanceReply = mondayReply(message);
  if (attendanceReply) return attendanceReply;

  try {
    const faq = await getSheetCsv();
    return cleanLineText(await askGemini(buildSystemPrompt(faq), message));
  } catch (error) {
    console.error("Unable to create Nong Gusto reply", error);
    return SERVICE_FALLBACK;
  }
}

export async function POST(request: Request) {
  const channelSecret = process.env.LINE_CHANNEL_SECRET;
  const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!channelSecret || !accessToken) {
    console.error("LINE credentials are not configured");
    return new Response("Server configuration error", { status: 500 });
  }

  const signature = request.headers.get("x-line-signature");
  const rawBody = await request.text();
  if (!signature || !validateSignature(rawBody, channelSecret, signature)) {
    return new Response("Invalid signature", { status: 401 });
  }

  let body: WebhookRequestBody;
  try {
    body = JSON.parse(rawBody) as WebhookRequestBody;
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const client = new messagingApi.MessagingApiClient({ channelAccessToken: accessToken });
  await Promise.all(
    body.events.map(async (event) => {
      if (event.type !== "message" || event.message.type !== "text" || !event.replyToken) return;

      const text = await createReply(event.message.text);
      await client.replyMessage({
        replyToken: event.replyToken,
        messages: [{ type: "text", text }],
      });
    }),
  );

  return Response.json({ ok: true });
}
