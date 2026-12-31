# Dockerfile para implantação no Easypanel / Cloud Run / Docker

# Estágio de Build
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci || npm install --no-audit --no-fund

COPY . .
RUN npm run build

# Estágio de Execução (Production)
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Instala ffmpeg e yt-dlp[default] (usa o Node 22 do container como JS runtime para downloads do YouTube e geração de capas)
RUN apk add --no-cache ffmpeg python3 py3-pip ca-certificates \
    && apk add --no-cache --virtual .ytdlp-build-deps build-base python3-dev libffi-dev openssl-dev brotli-dev \
    && (pip3 install --no-cache-dir --break-system-packages -U "yt-dlp[default]" || pip3 install --no-cache-dir --break-system-packages -U yt-dlp yt-dlp-ejs) \
    && apk del .ytdlp-build-deps

COPY package*.json ./
RUN npm ci --omit=dev || npm install --omit=dev --no-audit --no-fund

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/data ./data
COPY --from=builder /app/firebase-applet-config.json ./firebase-applet-config.json

EXPOSE 3000

CMD ["npm", "start"]
