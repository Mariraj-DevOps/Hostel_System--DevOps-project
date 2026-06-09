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
WORKDIR /app/services/attendance-reports-service
COPY services/attendance-reports-service/package*.json ./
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

# Copy service source
COPY services/attendance-reports-service ./services/attendance-reports-service

# Copy root package files
COPY package*.json ./

# Install only production dependencies
RUN npm install --omit=dev && \
    cd shared && npm install --omit=dev && \
    cd ../services/attendance-reports-service && npm install --omit=dev

# Copy generated Prisma client from builder
COPY --from=builder /app/shared/src/generated-client ./shared/src/generated-client

WORKDIR /app/services/attendance-reports-service

EXPOSE 3005

CMD ["node", "server.js"]
