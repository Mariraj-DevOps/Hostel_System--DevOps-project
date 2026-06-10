# Build stage
FROM node:22-alpine AS builder

RUN apk add --no-cache openssl libc6-compat

WORKDIR /app

# Copy root configurations
COPY package*.json ./
RUN npm install

# Copy prisma schema for client generation
COPY prisma ./prisma/

# Copy shared package
COPY backend/shared ./shared/
WORKDIR /app/shared
RUN npm install

# Copy service package
WORKDIR /app/services/api-gateway
COPY services/api-gateway/package*.json ./
RUN npm install

# Generate Prisma Client
WORKDIR /app
RUN DATABASE_URL="postgresql://user:pass@localhost:5432/db" npx prisma generate --schema=./prisma/schema.prisma

# Final production stage
FROM node:22-alpine

WORKDIR /app
RUN apk add --no-cache openssl libc6-compat

# Copy shared source
COPY shared ./shared

# Copy service source
COPY services/api-gateway ./services/api-gateway

# Copy root package files
COPY package*.json ./

# Install only production dependencies
RUN npm install --omit=dev && \
    cd shared && npm install --omit=dev && \
    cd ../services/api-gateway && npm install --omit=dev

# Copy generated Prisma client from builder
COPY --from=builder /app/shared/src/generated-client ./shared/src/generated-client

WORKDIR /app/services/api-gateway

EXPOSE 3001

CMD ["node", "server.js"]
