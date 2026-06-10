# API Gateway Dockerfile (PRODUCTION READY)

FROM node:20-alpine

# Set working directory
WORKDIR /app

# Install dependencies for native builds (sometimes needed for Prisma/shared)
RUN apk add --no-cache libc6-compat

# Copy package files first (better caching)
COPY package*.json ./

# Install dependencies (including shared workspace)
RUN npm install

# Copy all source code (including shared + prisma if needed at build time)
COPY . .

# If shared is a local workspace, ensure it builds (optional safety)
# RUN npm run build (only if you have build step)

# Expose API Gateway port
EXPOSE 3001

# Start server
CMD ["node", "server.js"]