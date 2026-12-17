FROM node:24-slim

WORKDIR /app

# Install dependencies first for layer caching
COPY package*.json ./
RUN npm ci

# Copy source and build production frontend bundle
COPY . .
RUN npm run build

# Ensure SQLite data directory exists for volume mounting
RUN mkdir -p /app/server/data

ENV NODE_ENV=production
ENV PORT=3001
ENV DB_PATH=/app/server/data/yuelang.db

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3001/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["npm", "start"]
