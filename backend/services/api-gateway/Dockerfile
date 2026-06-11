# API Gateway Dockerfile
# Build from backend root:
#   docker build -f services/api-gateway/Dockerfile -t api-gateway:latest .

FROM node:22-alpine

RUN apk add --no-cache libc6-compat

WORKDIR /app

# Monorepo shared package (service registry + ports)
COPY shared ./shared/

# API Gateway service
COPY services/api-gateway/package*.json ./services/api-gateway/
COPY services/api-gateway/server.js ./services/api-gateway/

WORKDIR /app/services/api-gateway

RUN npm install --omit=dev

EXPOSE 3001

CMD ["node", "server.js"]
