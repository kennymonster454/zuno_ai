# Gooby Cloud AI

A deployable Next.js app and chat API for Gooby, powered by the Vercel AI SDK and Vercel AI Gateway.

## Included

- `POST /api/chat` — validated, streaming chat endpoint.
- `GET /api/chat` — endpoint information.
- `GET /api/health` — deployment configuration check.
- Gooby's speaking guide is loaded as the server-side system prompt.
- AI Gateway model selection through environment variables.
- Optional model fallback list.
- A small mobile-friendly chat page at `/`.
- Request size and message-count limits, plus clear configuration errors.

## Deploy to Vercel

1. Import this GitHub repository into Vercel.
2. Set `AI_GATEWAY_MODEL` to an exact model ID from the live catalog: https://ai-gateway.vercel.sh/v1/models
3. On Vercel, AI Gateway can authenticate with the deployment's OIDC token. If using an API key instead, set `AI_GATEWAY_API_KEY` as a server-side environment variable.
4. Optionally set `AI_GATEWAY_FALLBACK_MODELS` to comma-separated model IDs from the same catalog.
5. Deploy.

Do not put API keys in browser code, commit them, or send them in chat. Never prefix a model ID with a made-up provider: use the exact catalog ID.

## API

Request:

```http
POST /api/chat
Content-Type: application/json

{
  "messages": [
    { "role": "user", "content": "Hey Gooby!" }
  ]
}
```

The response body is a streamed UTF-8 plain-text response. Send previous user and assistant messages to continue a conversation. The server limits a request to 24 messages, 12,000 characters per message, and 30,000 total characters.

Health check:

```http
GET /api/health
```

## Local development

Requires Node.js 22 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Fill in `.env.local` with a model ID and an AI Gateway API key if not using Vercel OIDC.

## Reliability notes

The AI Gateway can route across providers and can try configured fallback models. That reduces some provider-related failures, but cannot guarantee zero errors. Configure Vercel Firewall rate limiting before exposing the endpoint publicly. Add persistent user authentication and durable rate limiting before using this as a public multi-user service.

## Stack

- Next.js App Router
- TypeScript
- Vercel AI SDK 7
- Vercel AI Gateway
