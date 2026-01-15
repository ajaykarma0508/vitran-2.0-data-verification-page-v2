# ---------- Stage 1: Builder ----------
FROM node:20-bookworm AS builder
WORKDIR /app

RUN apt-get update && apt-get install -y \
    python3 make g++ openssl bash \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install

COPY . .
RUN npx prisma generate
RUN npm run build

# ---------- Stage 2: Runtime ----------
FROM node:20-bookworm
WORKDIR /app

COPY --from=builder /app ./

COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh

EXPOSE 4000
CMD ["./docker-entrypoint.sh"]
