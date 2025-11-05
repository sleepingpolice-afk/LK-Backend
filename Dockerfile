# Dockerfile untuk LintasKode Backend dengan pnpm

FROM node:20-alpine

# Install pnpm
RUN npm install -g pnpm

WORKDIR /app

# Copy package files dan prisma schema
COPY package.json pnpm-lock.yaml ./
COPY prisma ./prisma/

# Install all dependencies (including devDependencies untuk Prisma)
RUN pnpm install --frozen-lockfile

# Copy application code
COPY index.js ./
COPY data ./data/

# Generate Prisma client
RUN pnpm prisma:generate

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application with migration
CMD ["sh", "-c", "pnpm prisma:deploy && pnpm start"]
