# Imagem do application server (Express + Prisma)
FROM node:22-slim

# O CLI do Prisma (db push) precisa do OpenSSL
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Instala dependências primeiro para aproveitar o cache de camadas
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# prisma.config.ts exige DATABASE_URL só para carregar a configuração;
# o generate não conecta no banco, então um valor fictício basta no build.
RUN DATABASE_URL="postgresql://x:x@localhost:5432/x" npx prisma generate

ENV PORT=3000
EXPOSE 3000

# Cria/atualiza as tabelas e sobe a API (mesmo papel do provisioning/backend.sh)
CMD ["sh", "-c", "npx prisma db push && npx tsx src/server.ts"]
