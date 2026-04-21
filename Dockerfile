# Use official Node.js 20 Alpine for minimal image size
FROM node:20-alpine

WORKDIR /usr/src/app

# Copy dependency manifests first (Docker layer caching)
COPY package*.json ./

# Install production deps only
RUN npm ci --omit=dev

# Copy source code and static assets
COPY src/ src/
COPY public/ public/

# Cloud Run requires port 8080
EXPOSE 8080

# Health-check for container orchestrator
HEALTHCHECK --interval=30s --timeout=5s \
  CMD wget --quiet --tries=1 --spider http://localhost:8080/health || exit 1

CMD ["node", "src/server.js"]
