FROM node:22-alpine

WORKDIR /app

# Install production dependencies first for optimal layer caching
COPY package*.json ./
RUN npm ci --omit=dev

# Copy application source
COPY server.js ./
COPY src ./src
COPY views ./views
COPY public ./public
COPY data ./data

# Create non-root user for security
RUN chown -R node:node /app/data /app/public/uploads
USER node

EXPOSE 3000
EXPOSE 5514/udp

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "server.js"]

