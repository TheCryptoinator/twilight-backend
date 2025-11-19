#!/bin/bash

echo "🚀 Starting All Services in Docker..."
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker Desktop is not running!"
    echo ""
    echo "Please:"
    echo "  1. Open Docker Desktop application"
    echo "  2. Wait for Docker to fully start (whale icon in menu bar)"
    echo "  3. Run this script again: ./run-all-docker.sh"
    echo ""
    exit 1
fi

echo "✅ Docker is running"
echo ""

# Navigate to project directory
cd "$(dirname "$0")"

# Stop any existing containers
echo "🛑 Stopping existing containers..."
docker-compose down 2>/dev/null

# Build and start all services
echo "🔨 Building and starting all services (this may take a few minutes)..."
docker-compose up -d --build

echo ""
echo "⏳ Waiting for services to initialize..."
sleep 15

# Check status
echo ""
echo "📊 Service Status:"
docker-compose ps

echo ""
echo "⏳ Waiting for services to be healthy (30 more seconds)..."
sleep 30

# Check health
echo ""
echo "🏥 Health Checks:"
echo -n "Backend: "
BACKEND_STATUS=$(curl -s http://localhost:3000/health 2>/dev/null | jq -r '.status // "checking..."' || echo "starting...")
echo "$BACKEND_STATUS"

echo -n "Frontend: "
if curl -s http://localhost:5173 > /dev/null 2>&1; then
    echo "✅ Running"
else
    echo "⏳ Starting..."
fi

echo -n "Database: "
if docker-compose exec -T postgres pg_isready -U postgres > /dev/null 2>&1; then
    echo "✅ Ready"
else
    echo "⏳ Starting..."
fi

# Run migrations
echo ""
echo "🗄️  Running database migrations..."
docker-compose exec -T backend npm run migrate 2>&1 | tail -5

# Open in Chrome
echo ""
echo "🌐 Opening services in Chrome..."
open -a "Google Chrome" http://localhost:3000 http://localhost:3000/dashboard http://localhost:5173 2>/dev/null

echo ""
echo "✅ All services started!"
echo ""
echo "📋 Access URLs:"
echo "  - Backend API: http://localhost:3000"
echo "  - Dashboard: http://localhost:3000/dashboard"
echo "  - Frontend: http://localhost:5173"
echo ""
echo "📝 Useful Commands:"
echo "  View logs: docker-compose logs -f"
echo "  Restart: docker-compose restart"
echo "  Stop: docker-compose down"
echo "  Status: docker-compose ps"
echo ""

