FROM node:22-bookworm-slim AS base
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

FROM base AS build
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV DATABASE_URL=file:/app/data/habit-tracker.db \
    BUILD_STANDALONE=1
RUN mkdir -p /app/data \
    && ./node_modules/.bin/prisma generate \
    && ./node_modules/.bin/prisma migrate deploy \
    && npm run build

FROM build AS migration-deps
RUN npm install --prefix /migration --omit=dev --no-audit --no-fund \
    "prisma@$(node -p "require('./node_modules/prisma/package.json').version")" \
    "dotenv@$(node -p "require('./node_modules/dotenv/package.json').version")"

FROM base AS runner
ENV NODE_ENV=production \
    DATABASE_URL=file:/app/data/habit-tracker.db \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/node_modules/.prisma/client ./node_modules/.prisma/client
COPY --from=migration-deps --chown=node:node /migration /migration
COPY --from=build --chown=node:node /app/prisma /migration/prisma
COPY --from=build --chown=node:node /app/prisma.config.ts /migration/prisma.config.ts
RUN mkdir -p /app/data && chown node:node /app/data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health', { signal: AbortSignal.timeout(4000) }).then(r => { if (!r.ok) throw new Error('Health check returned ' + r.status) }).catch(err => { console.error(err); process.exitCode = 1 })"
CMD ["sh", "-c", "cd /migration && ./node_modules/.bin/prisma migrate deploy && cd /app && exec node server.js"]
