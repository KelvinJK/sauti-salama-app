# Build stage
FROM oven/bun:1 AS builder
WORKDIR /app

# Public browser API URL baked into the client bundle at build time.
ARG VITE_SAUTI_API_URL=http://localhost:3001
ENV VITE_SAUTI_API_URL=$VITE_SAUTI_API_URL \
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

CMD ["node", ".output/server/index.mjs"]
