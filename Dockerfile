# syntax=docker/dockerfile:1
# StockApp — Next.js 16 standalone + Prisma 7 (driver adapter pg)
#
#   docker build -t stock-app .
#   docker run -p 3000:3000 \
#     -e DATABASE_URL=postgresql://... \
#     -e BETTER_AUTH_SECRET=<random >= 32 ตัว> \
#     -e BETTER_AUTH_URL=http://localhost:3000 \
#     stock-app
#
#   migration (image แยก มี Prisma CLI):
#   docker build --target migrator -t stock-app-migrate .
#   docker run --rm -e DATABASE_URL=postgresql://... stock-app-migrate

ARG NODE_VERSION=22-alpine
ARG PNPM_VERSION=11

# ---------- base: node + pnpm (ผ่าน corepack) ----------
FROM node:${NODE_VERSION} AS base
ARG PNPM_VERSION
# libc6-compat: ให้ native binary บางตัว (เช่น sharp/SWC) ที่คาดหวัง glibc รันบน musl ได้
RUN apk add --no-cache libc6-compat \
 && corepack enable \
 && corepack prepare pnpm@${PNPM_VERSION} --activate
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

# ---------- deps: ติดตั้ง dependency ครบ (รวม devDeps เพื่อ build + prisma generate) ----------
FROM base AS deps
# pnpm-workspace.yaml ต้องมา — pnpm 11 อ่าน allowBuilds จากไฟล์นี้ (prisma, sharp, esbuild ...)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# postinstall = `prisma generate` → ต้องมี schema + config ก่อน install
COPY prisma/schema.prisma ./prisma/schema.prisma
COPY prisma.config.ts ./
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# ---------- builder: generate Prisma client + next build ----------
FROM base AS builder
# NEXT_PUBLIC_* ถูก inline เข้า bundle ฝั่ง client ตอน build → ต้องส่งเป็น build arg
#   docker build --build-arg NEXT_PUBLIC_APP_URL=https://stock.example.com .
ARG NEXT_PUBLIC_APP_URL=http://localhost:3000
ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# gen ซ้ำหลัง COPY . . เพื่อให้แน่ใจว่า src/generated/prisma ตรงกับ schema ล่าสุด
# (client ใน src/generated/prisma เป็น TS → next build จะ bundle เข้า .next/standalone ให้เอง)
RUN pnpm prisma generate
# lib/prisma.ts throw ถ้าไม่มี DATABASE_URL ตอน import (Next จะโหลด module ระหว่าง build)
# ใส่ค่า dummy เฉพาะ stage นี้ — PrismaPg ไม่ได้ connect ตอนสร้าง และค่านี้ไม่ติดไปถึง runner
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" pnpm build

# ---------- migrator: Prisma CLI + tsx สำหรับ migrate deploy / db seed ----------
FROM base AS migrator
COPY --from=deps /app/node_modules ./node_modules
# seed.ts import client จาก ../src/generated/prisma (gen ไว้ตอน postinstall ใน deps)
COPY --from=deps /app/src/generated ./src/generated
COPY package.json prisma.config.ts ./
COPY prisma ./prisma
# ให้ `prisma` และ `tsx` (คำสั่ง seed ใน prisma.config.ts) อยู่ใน PATH
# — ไม่ใช้ pnpm เพราะ pnpm ที่ corepack เตรียมไว้อยู่ใต้ /root ซึ่ง user node อ่านไม่ได้
ENV PATH=/app/node_modules/.bin:$PATH
USER node
CMD ["prisma", "migrate", "deploy"]

# ---------- runner: image production (ไม่มี pnpm/devDeps/source) ----------
FROM node:${NODE_VERSION} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# non-root user
RUN addgroup -S -g 1001 nodejs \
 && adduser -S -u 1001 -G nodejs nextjs

# standalone ไม่รวม public/ และ .next/static/ — ต้อง copy เอง
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
# secret (DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL) ส่งตอน `docker run -e` / compose — ห้าม bake ลง image
CMD ["node", "server.js"]
