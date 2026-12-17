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
    name: "Zuno Cloud AI",
    status: "online",
    engine: "Zuno self-hosted model API",
    endpoint: "POST /api/chat",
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

  const modelUrl = process.env.ZUNO_MODEL_URL?.trim().replace(/\/+$/, "");
  if (!modelUrl) {
    return jsonError("Zuno's own model server is not connected yet. Configure ZUNO_MODEL_URL after deploying the model API.", 503);
  }

  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (process.env.ZUNO_MODEL_TOKEN) {
      headers.Authorization = `Bearer ${process.env.ZUNO_MODEL_TOKEN}`;
    }
    const upstream = await fetch(`${modelUrl}/generate`, {
      method: "POST",
      headers,
      body: JSON.stringify({ messages }),
      signal: AbortSignal.timeout(55_000),
      cache: "no-store",
    });

    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => "");
      console.error("Zuno model server error:", upstream.status, detail.slice(0, 500));
      return jsonError(
        upstream.status === 503
          ? "Zuno's model server is online, but its model has not been trained and loaded yet."
          : "Zuno's model server could not generate a reply.",
        upstream.status === 503 ? 503 : 502,
      );
    }

    const result = await upstream.json() as { text?: unknown };
    if (typeof result.text !== "string") {
      return jsonError("Zuno's model server returned an invalid response.", 502);
    }
    return new Response(result.text, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Zuno model connection failed:", error);
    return jsonError("Could not connect to Zuno's own model server. Check that it is deployed and reachable.", 502);
  }
}
