FROM node:24-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && npm install --global npm@11.19.0

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 DATABASE_URL=file:/app/data/demo.db

# Dependencies first, so they are cached between builds.
# The postinstall step (prisma generate) needs the Prisma config and schema.
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
COPY src/lib/database-url.ts ./src/lib/
RUN npm ci

COPY . .
# The build prerenders some pages, which need the tables to exist: use a throwaway database.
RUN export DATABASE_URL=file:/tmp/build.db \
  && npx prisma migrate deploy \
  && npm run build -- --webpack \
  && rm /tmp/build.db \
  && mkdir -p data && chown -R node:node data .next

ENV NODE_ENV=production
USER node
EXPOSE 3000
CMD ["sh", "docker-entrypoint.sh"]
