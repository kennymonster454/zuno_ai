export const runtime = "nodejs";

export async function GET() {
  const configured = Boolean(process.env.AI_GATEWAY_MODEL);
  const authenticated = Boolean(
    process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN,
  );

  return Response.json(
    {
      service: "gooby-cloud-ai",
      status: configured && authenticated ? "ready" : "needs-configuration",
      modelConfigured: configured,
      gatewayAuthenticationAvailable: authenticated,
      timestamp: new Date().toISOString(),
    },
    { status: configured && authenticated ? 200 : 503 },
  );
}
