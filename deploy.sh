#!/bin/bash
set -e

echo "🚀 Starting deployment..."

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from .env.example..."
    cp .env.example .env
    echo "✅ Please edit .env file with your settings"
    exit 1
fi

# Pull latest code (if using git)
# git pull origin main

# Build and start with docker-compose
echo "📦 Building Docker images..."
docker-compose down
docker-compose build

echo "🚀 Starting services..."
docker-compose up -d

# Wait for postgres to be ready
echo "⏳ Waiting for database to be ready..."
sleep 5

# Run database migrations
echo "📊 Running database migrations..."
docker-compose exec -T api pnpm prisma:deploy || docker-compose exec api pnpm prisma migrate deploy

# Seed database
echo "🌱 Seeding database..."
docker-compose exec -T api pnpm prisma:seed || true

echo "✅ Deployment complete!"
echo ""
echo "📋 Services status:"
docker-compose ps

echo ""
echo "🔗 API is running at: http://localhost:3000"
echo "📊 Health check: http://localhost:3000/health"


