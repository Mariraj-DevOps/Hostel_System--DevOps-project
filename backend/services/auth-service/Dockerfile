# Build stage
FROM node:22-alpine AS builder

RUN apk add --no-cache openssl libc6-compat

WORKDIR /app

# Copy root configurations
COPY package*.json ./
RUN npm install

COPY prisma ./prisma/

# Copy shared package
COPY shared ./shared/
WORKDIR /app/shared
RUN npm install

# Copy service package
WORKDIR /app/services/auth-service
COPY services/auth-service/package*.json ./
RUN npm install

# Generate Prisma Client
WORKDIR /app
RUN DATABASE_URL="postgresql://user:pass@localhost:5432/db" npx prisma generate --schema=./prisma/schema.prisma

# Final production stage
FROM node:22-alpine

RUN apk add --no-cache openssl libc6-compat

WORKDIR /app

# Copy shared source
COPY shared ./shared

# Copy prisma schema and seed script
COPY prisma ./prisma

# Copy service source
COPY services/auth-service ./services/auth-service

# Copy root package files
COPY package*.json ./

# Install only production dependencies
RUN npm install --omit=dev && \
    cd shared && npm install --omit=dev && \
    cd ../services/auth-service && npm install --omit=dev

# Copy generated Prisma client from builder
COPY --from=builder /app/shared/src/generated-client ./shared/src/generated-client

WORKDIR /app/services/auth-service

EXPOSE 3002

# Run migrations and seed on startup
CMD npx prisma db push --schema=../../prisma/schema.prisma --skip-generate && npx prisma db seed --schema=../../prisma/schema.prisma && node server.js
