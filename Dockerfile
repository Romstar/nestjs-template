# syntax=docker/dockerfile:1

FROM node:24-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S nestjs && adduser -S nestjs -G nestjs
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=builder /app/dist ./dist
USER nestjs
EXPOSE 3000
# ECS sends SIGTERM; Nest enableShutdownHooks handles it before SIGKILL.
STOPSIGNAL SIGTERM
CMD ["node", "dist/main.js"]
