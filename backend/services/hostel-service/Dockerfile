FROM node:22-alpine
RUN apk add --no-cache openssl libc6-compat
WORKDIR /app
COPY prisma ./prisma
COPY package.json ./
RUN npm install
COPY shared ./shared
WORKDIR /app/shared
RUN npm install
WORKDIR /app
RUN ./node_modules/.bin/prisma generate --schema=./prisma/schema.prisma
WORKDIR /app/services/hostel-service
COPY services/hostel-service ./
RUN npm install
EXPOSE 3004
CMD ["node", "server.js"]
