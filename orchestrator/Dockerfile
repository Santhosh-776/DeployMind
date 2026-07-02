FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build

# ─── Production image ─────────────────────────────────────────────────────────
FROM node:20-alpine AS production

# Install docker CLI so orchestrator can run docker commands on the host socket
RUN apk add --no-cache docker-cli git

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist

# Create directory for target app
RUN mkdir -p /app/target

EXPOSE 4000

CMD ["node", "dist/index.js"]
