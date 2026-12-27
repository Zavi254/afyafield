# syntax=docker/dockerfile:1
#
# Build with the repo root as context (needed for pnpm workspace resolution):
#   docker build -f api/Dockerfile -t afyafield-api:local .

# ---------- Stage 1: build ----------
# Full image, not -slim: argon2's native binary resolution and prisma generate
# need the fuller toolchain at build time.
FROM node:20-bookworm AS build

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

WORKDIR /repo

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY api/package.json ./api/package.json
COPY shared/package.json ./shared/package.json

RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store \
    pnpm install --frozen-lockfile --store-dir /pnpm-store --filter @afyafield/api... --filter @afyafield/shared

COPY shared ./shared
COPY api ./api

WORKDIR /repo/shared
RUN pnpm exec tsc --noEmit false

RUN node -e "const fs=require('fs'); const path=require('path'); \
  function walk(dir){for(const f of fs.readdirSync(dir)){const p=path.join(dir,f); if(fs.statSync(p).isDirectory()) walk(p); else if(f.endsWith('.js')){ \
    const src=fs.readFileSync(p,'utf8'); \
    const fixed=src.replace(/((?:from|import)\s*\(?['\"])(\.\.?\/[^'\"]+)(['\"])/g, (m,pre,spec,post)=> spec.endsWith('.js')?m:pre+spec+'.js'+post); \
    if(fixed!==src) fs.writeFileSync(p,fixed); }}} \
  walk('dist');"

RUN node -e "const fs=require('fs'); const p=JSON.parse(fs.readFileSync('package.json','utf8')); p.main='./dist/index.js'; p.types='./dist/index.d.ts'; fs.writeFileSync('package.json', JSON.stringify(p, null, 2));"

WORKDIR /repo/api

# Must run before `build`: the compiled output imports the generated client's types.
# prisma.config.ts requires DATABASE_URL to exist just to load (generate itself
# never connects to it) — a fake placeholder, scoped only to this RUN, is enough.
RUN DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder" pnpm run prisma:generate

RUN pnpm run build

# ---------- Stage 2: production node_modules ----------
# A separate --prod install (not just pruning stage 1) so dev dependencies
# (tsx, typescript, prisma CLI, @types/*) never end up in the runtime image.
FROM node:20-bookworm AS prod-deps

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

WORKDIR /repo

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY api/package.json ./api/package.json
COPY shared/package.json ./shared/package.json
COPY shared ./shared

RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store \
    pnpm install --frozen-lockfile --prod --store-dir /pnpm-store --filter @afyafield/api... --filter @afyafield/shared

COPY --from=build /repo/shared/package.json ./shared/package.json
COPY --from=build /repo/shared/dist ./shared/dist

COPY api/prisma ./api/prisma
COPY api/prisma.config.ts ./api/prisma.config.ts

WORKDIR /repo/api
RUN DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder" pnpm dlx prisma@7.10.1 generate

# ---------- Stage 3: runtime ----------
FROM node:20-bookworm-slim AS runtime

ENV NODE_ENV=production

RUN groupadd --gid 1001 nodeapp && \
    useradd --uid 1001 --gid nodeapp --shell /bin/false --create-home nodeapp

WORKDIR /app

COPY --from=prod-deps --chown=nodeapp:nodeapp /repo/node_modules ./node_modules
COPY --from=prod-deps --chown=nodeapp:nodeapp /repo/shared ./shared
COPY --from=prod-deps --chown=nodeapp:nodeapp /repo/api/node_modules ./api/node_modules
COPY --from=prod-deps --chown=nodeapp:nodeapp /repo/api/package.json ./api/package.json
COPY --from=prod-deps --chown=nodeapp:nodeapp /repo/api/prisma ./api/prisma

COPY --from=build --chown=nodeapp:nodeapp /repo/api/dist ./api/dist

WORKDIR /app/api

USER nodeapp

EXPOSE 4000

CMD ["node", "dist/index.js"]
