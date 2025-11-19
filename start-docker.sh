#!/bin/bash

# Start Docker services for Twilight Backend and Frontend

echo "🚀 Starting Twilight Services with Docker..."
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running!"
    echo ""
    echo "Please start Docker Desktop first:"
    echo "  1. Open Docker Desktop application"
    echo "  2. Wait for Docker to fully start (whale icon in menu bar)"
    echo "  3. Run this script again"
    exit 1
fi

echo "✅ Docker is running"
echo ""

# Stop any existing containers
echo "🛑 Stopping existing containers..."
docker-compose down 2>/dev/null

# Build and start services
echo "🔨 Building and starting services..."
docker-compose up -d --build

echo ""
echo "⏳ Waiting for services to start..."
sleep 5

# Check status
echo ""
echo "📊 Service Status:"
docker-compose ps

echo ""
echo "⏳ Waiting for services to be ready (30 seconds)..."
sleep 30

# Check health
echo ""
echo "🏥 Health Checks:"
echo -n "Backend: "
curl -s http://localhost:3000/health 2>/dev/null | jq -r '.status // "checking..."' || echo "starting..."

echo -n "Frontend: "
curl -s http://localhost:5173 > /dev/null 2>&1 && echo "running" || echo "starting..."

echo ""
echo "✅ Services started!"
echo ""
echo "📋 Next Steps:"
echo "  1. Run database migrations:"
echo "     docker-compose exec backend npm run migrate"
echo ""
echo "  2. Access services:"
echo "     - Backend API: http://localhost:3000"
echo "     - Dashboard: http://localhost:3000/dashboard"
echo "     - Frontend: http://localhost:5173"
echo ""
echo "  3. View logs:"
echo "     docker-compose logs -f"
echo ""
echo "  4. Stop services:"
echo "     docker-compose down"
echo ""

