FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build

# ─── Production ───────────────────────────────────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist

EXPOSE 3001

CMD ["node", "dist/index.js"]

# ─── HOW TO BREAK THIS FOR DEMO ───────────────────────────────────────────────
# To simulate a build failure, uncomment one of:
#   RUN npm install this-package-does-not-exist-xyz
#   RUN exit 1
#
# To simulate a missing env var (runtime failure), add to src/index.ts:
#   if (!process.env.REQUIRED_SECRET) throw new Error("Missing REQUIRED_SECRET");
