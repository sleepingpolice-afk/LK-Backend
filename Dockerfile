# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

# Copy source code
COPY . .

# Generate Prisma client and build the application
RUN npm run prisma:generate
RUN npm run build

# Debug: List locations of Prisma-related files
RUN echo "Searching for Prisma files..." && \
    find /app -name "*.prisma" -o -path "*prisma*" | sort

# Debug: Print the entire directory structure to see where the schools.json might be
RUN echo "Printing directory structure:" && \
    find /app -type f -name "*.json" | sort && \
    echo "Complete directory listing:" && \
    find /app -type f | grep -v "node_modules" | sort

# Prune dev dependencies after build
RUN npm prune --omit=dev

# Production stage
FROM node:18-alpine

WORKDIR /app

# Copy application files and production dependencies from builder
COPY --from=builder /app ./

# Expose the port the app runs on
EXPOSE 3000

# Command to run the application
CMD ["npm", "start"]