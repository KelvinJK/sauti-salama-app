# Build stage
FROM oven/bun:1 AS builder
WORKDIR /app

# Public browser values are baked into the client bundle at build time.
# Pass them as build args (docker compose reads them from .env). Only VITE_SUPABASE_URL and
# VITE_SUPABASE_PUBLISHABLE_KEY are required; the rest switch optional features.
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_SAUTI_API_URL=""
ARG VITE_ENABLE_PHONE_AUTH=""
ARG VITE_MMAMA_NUMBER=""
ARG VITE_ASSISTANT_SERVER_RAG=""
ARG VITE_SEASONAL_THEME=""
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_PUBLISHABLE_KEY=$VITE_SUPABASE_PUBLISHABLE_KEY \
    VITE_SAUTI_API_URL=$VITE_SAUTI_API_URL \
    VITE_ENABLE_PHONE_AUTH=$VITE_ENABLE_PHONE_AUTH \
    VITE_MMAMA_NUMBER=$VITE_MMAMA_NUMBER \
    VITE_ASSISTANT_SERVER_RAG=$VITE_ASSISTANT_SERVER_RAG \
    VITE_SEASONAL_THEME=$VITE_SEASONAL_THEME \
    SERVER_PRESET=node

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .
RUN bun run build

# Runtime stage: only the self-contained Nitro output is shipped.
FROM node:22-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY --from=builder /app/.output ./.output

EXPOSE 3000
USER node

# Server-side values are provided at runtime via environment variables:
#   SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY (required)
#   SUPABASE_SERVICE_ROLE_KEY (account deletion, impact counters)
#   LLM_API_KEY, LLM_MODEL (optional server answers in the assistant)
CMD ["node", ".output/server/index.mjs"]
