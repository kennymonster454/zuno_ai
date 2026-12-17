export const runtime = "nodejs";

export async function GET() {
  const modelUrl = process.env.ZUNO_MODEL_URL?.trim().replace(/\/+$/, "");
  if (!modelUrl) {
    return Response.json({
      service: "zuno-cloud-ai",
      status: "needs-model-server",
      modelServerConfigured: false,
      modelLoaded: false,
    }, { status: 503 });
  }

  try {
    const headers: Record<string, string> = {};
    if (process.env.ZUNO_MODEL_TOKEN) {
      headers.Authorization = `Bearer ${process.env.ZUNO_MODEL_TOKEN}`;
    }
    const response = await fetch(`${modelUrl}/health`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const data = await response.json().catch(() => ({}));
    const loaded = response.ok && data.modelLoaded === true;
    return Response.json({
      service: "zuno-cloud-ai",
      status: loaded ? "ready" : "model-not-loaded",
      modelServerConfigured: true,
      modelLoaded: loaded,
    }, { status: loaded ? 200 : 503 });
  } catch {
    return Response.json({
      service: "zuno-cloud-ai",
      status: "model-server-unreachable",
      modelServerConfigured: true,
      modelLoaded: false,
    }, { status: 503 });
  }
}
