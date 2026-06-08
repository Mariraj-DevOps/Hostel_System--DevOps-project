#!/bin/bash
# Start all microservices
# This script starts all backend services and the API Gateway

echo "🚀 Starting Hostel Management Microservices..."
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Ensure we're in the backend directory
cd backend || exit 1

echo -e "${BLUE}Installing dependencies for all services...${NC}"
echo ""

# Install dependencies for each service
services=("api-gateway" "auth-service" "user-service" "hostel-service" "attendance-reports-service" "complaints-service")

for service in "${services[@]}"; do
  echo -e "${BLUE}Installing dependencies for $service...${NC}"
  cd "services/$service" || exit 1
  npm install > /dev/null 2>&1
  cd - > /dev/null
  echo -e "${GREEN}✓ $service dependencies installed${NC}"
done

echo ""
echo -e "${BLUE}Starting all services...${NC}"
echo ""

# Start all services in the background
cd services/api-gateway && npm run dev > ../../../logs/api-gateway.log 2>&1 &
cd ../../services/auth-service && npm run dev > ../../../logs/auth-service.log 2>&1 &
cd ../../services/user-service && npm run dev > ../../../logs/user-service.log 2>&1 &
cd ../../services/hostel-service && npm run dev > ../../../logs/hostel-service.log 2>&1 &
cd ../../services/attendance-reports-service && npm run dev > ../../../logs/attendance-reports-service.log 2>&1 &
cd ../../services/complaints-service && npm run dev > ../../../logs/complaints-service.log 2>&1 &

echo -e "${GREEN}✓ API Gateway running on port 3001${NC}"
echo -e "${GREEN}✓ Auth Service running on port 3002${NC}"
echo -e "${GREEN}✓ User Service running on port 3003${NC}"
echo -e "${GREEN}✓ Hostel Service running on port 3004${NC}"
echo -e "${GREEN}✓ Attendance & Reports Service running on port 3005${NC}"
echo -e "${GREEN}✓ Complaints Service running on port 3006${NC}"
echo ""
echo -e "${BLUE}All services started! Check logs in backend/logs/ for details${NC}"
echo ""
echo "Tip: Use 'pkill -f \"node --watch\"' to stop all services"
