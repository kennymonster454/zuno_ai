import { streamText, type ModelMessage } from "ai";
import { GOOBY_SYSTEM_PROMPT } from "@/lib/personality";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_MESSAGES = 24;
const MAX_MESSAGE_CHARS = 12_000;
const MAX_TOTAL_CHARS = 30_000;

type IncomingMessage = {
  role: "user" | "assistant";
  content: string;
};

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function isIncomingMessage(value: unknown): value is IncomingMessage {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    (item.role === "user" || item.role === "assistant") &&
    typeof item.content === "string" &&
    item.content.trim().length > 0 &&
    item.content.length <= MAX_MESSAGE_CHARS
  );
}

export async function GET() {
  return Response.json({
    name: "Gooby Cloud AI",
    status: "online",
    endpoint: "POST /api/chat",
    request: { messages: [{ role: "user", content: "Hello Gooby!" }] },
    response: "A streamed plain-text response.",
  });
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }

  if (!body || typeof body !== "object" || !Array.isArray((body as Record<string, unknown>).messages)) {
    return jsonError('Send JSON with a "messages" array.', 400);
  }

  const rawMessages = (body as { messages: unknown[] }).messages;

  if (rawMessages.length === 0 || rawMessages.length > MAX_MESSAGES) {
    return jsonError(`Send between 1 and ${MAX_MESSAGES} messages.`, 400);
  }

  if (!rawMessages.every(isIncomingMessage)) {
    return jsonError("Each message needs a valid user/assistant role and non-empty text content.", 400);
  }

  const messages = rawMessages as IncomingMessage[];
  const totalChars = messages.reduce((total, item) => total + item.content.length, 0);

  if (totalChars > MAX_TOTAL_CHARS) {
    return jsonError("Conversation is too long. Shorten the message history and retry.", 413);
  }

  const model = process.env.AI_GATEWAY_MODEL?.trim();
  if (!model) {
    return jsonError("AI is not configured yet. Set AI_GATEWAY_MODEL in the Vercel project environment variables.", 503);
  }

  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) {
    return jsonError("AI Gateway authentication is missing. Configure AI_GATEWAY_API_KEY or enable Vercel OIDC for this deployment.", 503);
  }

  const fallbackModels = (process.env.AI_GATEWAY_FALLBACK_MODELS ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  try {
    const result = streamText({
      model,
      system: GOOBY_SYSTEM_PROMPT,
      messages: messages.map((item) => ({
        role: item.role,
        content: item.content,
      })) as ModelMessage[],
      ...(fallbackModels.length > 0
        ? { providerOptions: { gateway: { models: fallbackModels } } }
        : {}),
      onError({ error }) {
        console.error("Gooby generation stream failed:", error);
      },
    });

    return result.toTextStreamResponse({
      headers: {
        "Cache-Control": "no-store, no-transform",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Gooby request failed:", error);
    return jsonError("Gooby could not start a response. Please try again.", 502);
  }
}
