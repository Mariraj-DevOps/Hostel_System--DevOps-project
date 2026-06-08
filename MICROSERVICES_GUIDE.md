# Hostel Management System - Microservices Setup

## 🏗️ Architecture Overview

This project has been converted from a monolith to a **microservices architecture** with the following services:

### Service Ports
- **API Gateway** (3001) - Main entry point, routes requests to services
- **Auth Service** (3002) - Authentication & user login
- **User Service** (3003) - Student & Warden management
- **Hostel Service** (3004) - Hostel & Room management
- **Attendance & Reports Service** (3005) - Attendance tracking & report generation
- **Complaints Service** (3006) - Complaint management

## 📁 Directory Structure

```
backend/
├── shared/
│   ├── middleware/       # Shared authentication middleware
│   ├── config/          # Service configuration & routing
│   └── utils/           # Shared utilities
├── services/
│   ├── api-gateway/     # API Gateway (port 3001)
│   ├── auth-service/    # Auth Service (port 3002)
│   ├── user-service/    # User Service (port 3003)
│   ├── hostel-service/  # Hostel Service (port 3004)
│   ├── attendance-reports-service/  # Attendance & Reports (port 3005)
│   └── complaints-service/          # Complaints Service (port 3006)
└── prisma/              # Database schema (shared)
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ installed
- npm 9+ installed
- Prisma CLI setup complete

### 1. Install Dependencies

**Frontend:**
```bash
npm install
```

**Backend:** Each service has its own dependencies, but you can install all at once:
```bash
cd backend/services/api-gateway && npm install
cd ../auth-service && npm install
cd ../user-service && npm install
cd ../hostel-service && npm install
cd ../attendance-reports-service && npm install
cd ../complaints-service && npm install
```

### 2. Setup Database

```bash
cd backend
npx prisma migrate dev --name init
npx prisma db seed    # Optional: seed with sample data
```

### 3. Start All Services

#### On Windows:
```bash
start-services.bat
```

#### On macOS/Linux:
```bash
chmod +x start-services.sh
./start-services.sh
```

#### Manual Start (if scripts don't work):
Open 6 terminal windows and run in each:

Terminal 1 - API Gateway:
```bash
cd backend/services/api-gateway
npm run dev
```

Terminal 2 - Auth Service:
```bash
cd backend/services/auth-service
npm run dev
```

Terminal 3 - User Service:
```bash
cd backend/services/user-service
npm run dev
```

Terminal 4 - Hostel Service:
```bash
cd backend/services/hostel-service
npm run dev
```

Terminal 5 - Attendance & Reports Service:
```bash
cd backend/services/attendance-reports-service
npm run dev
```

Terminal 6 - Complaints Service:
```bash
cd backend/services/complaints-service
npm run dev
```

### 4. Start Frontend

```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

## 🔌 API Gateway Routing

All frontend requests go through the API Gateway at `http://localhost:3001/api`

The gateway automatically routes requests to the correct service:
- `/api/auth/*` → Auth Service (3002)
- `/api/students/*` → User Service (3003)
- `/api/wardens/*` → User Service (3003)
- `/api/hostels/*` → Hostel Service (3004)
- `/api/attendance/*` → Attendance & Reports Service (3005)
- `/api/reports/*` → Attendance & Reports Service (3005)
- `/api/complaints/*` → Complaints Service (3006)

## ⚙️ Configuration

### Frontend Config
Update `src/config.ts` to change the API Gateway URL:

```typescript
export const API_BASE = process.env.VITE_API_BASE || 'http://localhost:3001/api';
```

Or set the environment variable in `.env.local`:
```
VITE_API_BASE=http://your-api-gateway:3001/api
```

### Backend Environment Variables
Each service can be configured via `.env` files. The key variable is `JWT_SECRET`:

Create `.env` in each service directory:
```
JWT_SECRET=your-secret-key-here
```

## 🗄️ Database

All services share the same Prisma database setup. The database configuration is in `backend/prisma/`.

### Run Migrations
```bash
cd backend
npx prisma migrate dev --name <migration-name>
```

### View Database
```bash
cd backend
npx prisma studio
```

## 📝 Environment Setup

### Windows Batch File (.bat)
The `start-services.bat` script:
- Installs dependencies for each service
- Opens each service in a separate command window
- Shows URLs for each service

### Bash Script (.sh)
The `start-services.sh` script:
- Installs dependencies for each service
- Starts services in the background
- Logs to `backend/logs/` directory

## 🛑 Stopping Services

### If using batch/shell scripts:
- Close each terminal window, or
- Run: `pkill -f "node --watch"` (macOS/Linux)

### If started manually:
- Stop each terminal with `Ctrl+C`

## 🔍 Health Checks

Each service has a `/health` endpoint:
- `http://localhost:3001/api/health` - API Gateway
- `http://localhost:3002/health` - Auth Service
- `http://localhost:3003/health` - User Service
- `http://localhost:3004/health` - Hostel Service
- `http://localhost:3005/health` - Attendance & Reports Service
- `http://localhost:3006/health` - Complaints Service

## 🔐 Authentication

The Auth Service handles JWT token generation and validation:
1. Login via Auth Service → Get JWT token
2. Include token in `Authorization: Bearer <token>` header for authenticated requests
3. API Gateway forwards the token to the target service
4. Each service validates the token using shared middleware

## 📊 Database Schema

The database is shared across all services. Key models:
- `User` - Authentication & role management
- `Student` - Student information
- `Warden` - Warden information
- `Hostel` - Hostel information
- `Room` - Room information within hostels
- `Attendance` - Attendance records
- `Complaint` - Complaint records

## 🆘 Troubleshooting

### Services won't start
- Ensure port 3001-3006 are not in use: `netstat -tuln | grep LISTEN` (Linux/Mac) or `netstat -ano` (Windows)
- Check Node.js version: `node --version` (should be 18+)

### Database errors
- Run migrations: `cd backend && npx prisma migrate dev`
- Check database connection string in `.env`

### CORS errors
- All services have CORS enabled
- Check that requests are using correct API Gateway URL: `http://localhost:3001/api`

### Token errors
- Ensure JWT_SECRET is set in each service's `.env` file
- Token expiry is set to 24 hours by default

## 📚 API Documentation

### Key Endpoints (via API Gateway)

**Authentication:**
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

**Students:**
- `GET /api/students` - List students
- `POST /api/students` - Create student (Admin)
- `PUT /api/students/{id}` - Update student (Admin)
- `DELETE /api/students/{id}` - Delete student (Admin)
- `PUT /api/students/{id}/password` - Change password (Admin)

**Wardens:**
- `GET /api/wardens` - List wardens (Admin)
- `POST /api/wardens` - Create warden (Admin)
- `PUT /api/wardens/{id}` - Update warden (Admin)
- `DELETE /api/wardens/{id}` - Delete warden (Admin)
- `PUT /api/wardens/{id}/password` - Change password (Admin)

**Hostels:**
- `GET /api/hostels` - List hostels
- `POST /api/hostels` - Create hostel (Admin)
- `PUT /api/hostels/{id}` - Update hostel (Admin)
- `DELETE /api/hostels/{id}` - Delete hostel (Admin)
- `GET /api/hostels/{id}/rooms` - List rooms in hostel
- `POST /api/hostels/{id}/rooms` - Create room (Admin)
- `PUT /api/hostels/{hostelId}/rooms/{roomId}` - Update room (Admin)
- `DELETE /api/hostels/{hostelId}/rooms/{roomId}` - Delete room (Admin)

**Attendance:**
- `GET /api/attendance` - List attendance records
- `POST /api/attendance` - Mark attendance (Admin/Warden)
- `GET /api/attendance/summary` - Attendance summary

**Reports:**
- `GET /api/reports/hostels` - Hostel reports (Admin)
- `GET /api/reports/attendance` - Attendance reports (Admin)

**Complaints:**
- `GET /api/complaints` - List complaints
- `POST /api/complaints` - File complaint (Student)
- `PATCH /api/complaints/{id}/status` - Update status (Admin/Warden)

## 📞 Support

For issues or questions, check the logs in each service's terminal or see troubleshooting section above.
