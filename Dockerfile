FROM node:22-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN corepack enable && corepack prepare pnpm@11.9.0 --activate

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV SKIP_ENV_VALIDATION=1 \
    BETTER_AUTH_SECRET=build-only-placeholder \
    NEO_ENDPOINT=https://s3-stage.biznetgio.net \
    NEO_ACCESS_KEY=build-only \
    NEO_SECRET=build-only

RUN pnpm build

FROM base AS runner
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/data/uploads ./data/uploads
RUN mkdir -p uploads && chown -R node:node uploads .next

USER node
EXPOSE 3000
CMD ["node", "node_modules/next/dist/bin/next", "start"]
