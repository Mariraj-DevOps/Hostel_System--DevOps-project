# Quick Reference - Microservices Architecture

## 🎯 Quick Start

### Windows
```bash
start-services.bat
```

### macOS/Linux
```bash
./start-services.sh
```

### Manual (All Platforms)
Open 6 terminals and run:
```bash
# Terminal 1
cd backend/services/api-gateway && npm run dev

# Terminal 2
cd backend/services/auth-service && npm run dev

# Terminal 3
cd backend/services/user-service && npm run dev

# Terminal 4
cd backend/services/hostel-service && npm run dev

# Terminal 5
cd backend/services/attendance-reports-service && npm run dev

# Terminal 6
cd backend/services/complaints-service && npm run dev
Oh myyy god```

## 📍 Service Ports

| Service | Port | URL |
|---------|------|-----|
| API Gateway | 3001 | http://localhost:3001/api |
| Auth Service | 3002 | http://localhost:3002 |
| User Service | 3003 | http://localhost:3003 |
| Hostel Service | 3004 | http://localhost:3004 |
| Attendance & Reports | 3005 | http://localhost:3005 |
| Complaints Service | 3006 | http://localhost:3006 |
| Frontend | 5173 | http://localhost:5173 |

## 📁 Service Structure

```
services/
├── api-gateway/
│   ├── server.js
│   └── package.json
├── auth-service/
│   ├── server.js
│   ├── routes/auth.js
│   └── package.json
├── user-service/
│   ├── server.js
│   ├── routes/students.js
│   ├── routes/wardens.js
│   └── package.json
├── hostel-service/
│   ├── server.js
│   ├── routes/hostels.js
│   └── package.json
├── attendance-reports-service/
│   ├── server.js
│   ├── routes/attendance.js
│   ├── routes/reports.js
│   └── package.json
└── complaints-service/
    ├── server.js
    ├── routes/complaints.js
    └── package.json
```

## 🔄 Request Flow

```
Frontend (localhost:5173)
        ↓
API Gateway (localhost:3001)
        ↓
Routes to appropriate service:
├→ /auth → Auth Service (3002)
├→ /students, /wardens → User Service (3003)
├→ /hostels → Hostel Service (3004)
├→ /attendance, /reports → Attendance & Reports (3005)
└→ /complaints → Complaints Service (3006)
        ↓
    Shared Prisma Database
```

## 🔐 Authentication Flow

1. User logs in via Auth Service (`POST /api/auth/login`)
2. Auth Service returns JWT token
3. Frontend stores token in localStorage
4. Frontend sends token in `Authorization: Bearer <token>` header
5. API Gateway forwards request with token to target service
6. Service validates token using shared middleware
7. Authenticated request processed and response returned

## 📋 Environment Variables

Create `.env` in each service (optional, defaults are provided):

```env
JWT_SECRET=your-secret-key
NODE_ENV=development
```

## 🆘 Stopping All Services

### On Windows:
- Close each terminal window manually, or use Task Manager to kill node.exe

### On macOS/Linux:
```bash
pkill -f "node --watch"
```

## ✅ Health Checks

Test if services are running:
```bash
# API Gateway health
curl http://localhost:3001/api/health

# Individual service health
curl http://localhost:3002/health
curl http://localhost:3003/health
curl http://localhost:3004/health
curl http://localhost:3005/health
curl http://localhost:3006/health
```

All should return:
```json
{
  "status": "OK",
  "service": "Service Name",
  "timestamp": "2025-XX-XXTXX:XX:XX.XXXZ"
}
```

## 🗄️ Database Setup

First time setup:
```bash
cd backend
npx prisma migrate dev --name init
npx prisma db seed  # Optional
```

View/edit database:
```bash
cd backend
npx prisma studio
```

## 🔗 API Endpoints Reference

All requests go through API Gateway at `http://localhost:3001/api`

**Authentication:**
- `POST /api/auth/login` - Login & get token
- `GET /api/auth/me` - Get current user (requires token)

**Students (User Service):**
- `GET /api/students` - List students
- `POST /api/students` - Create (Admin only)
- `PUT /api/students/{id}` - Update (Admin only)
- `DELETE /api/students/{id}` - Delete (Admin only)
- `PUT /api/students/{id}/password` - Change password (Admin only)

**Wardens (User Service):**
- `GET /api/wardens` - List wardens (Admin only)
- `POST /api/wardens` - Create (Admin only)
- `PUT /api/wardens/{id}` - Update (Admin only)
- `DELETE /api/wardens/{id}` - Delete (Admin only)

**Hostels (Hostel Service):**
- `GET /api/hostels` - List hostels
- `POST /api/hostels` - Create (Admin only)
- `PUT /api/hostels/{id}` - Update (Admin only)
- `DELETE /api/hostels/{id}` - Delete (Admin only)

**Rooms (Hostel Service):**
- `GET /api/hostels/{id}/rooms` - List rooms in hostel
- `POST /api/hostels/{id}/rooms` - Create room (Admin only)
- `PUT /api/hostels/{hostelId}/rooms/{roomId}` - Update room (Admin only)
- `DELETE /api/hostels/{hostelId}/rooms/{roomId}` - Delete room (Admin only)

**Attendance (Attendance & Reports):**
- `GET /api/attendance` - Get attendance records
- `POST /api/attendance` - Mark attendance (Admin/Warden only)
- `GET /api/attendance/summary` - Get attendance summary

**Reports (Attendance & Reports):**
- `GET /api/reports/hostels` - Hostel reports (Admin only)
- `GET /api/reports/attendance` - Attendance reports (Admin only)

**Complaints (Complaints Service):**
- `GET /api/complaints` - List complaints
- `POST /api/complaints` - File complaint (Student only)
- `PATCH /api/complaints/{id}/status` - Update status (Admin/Warden only)

## 📝 Headers

All requests should include:
```
Content-Type: application/json
Authorization: Bearer <token>  (for authenticated endpoints)
```

## 🚀 Deployment

Each service can be deployed independently:

1. **Build:** Each service is already production-ready (Node.js with ES modules)
2. **Environment:** Set environment variables on deployment platform
3. **Database:** Ensure database is accessible from all services
4. **Ports:** Use environment variable to set port per service:
   ```
   PORT=3002 npm start
   ```

## 📚 More Info

See `MICROSERVICES_GUIDE.md` for detailed setup and troubleshooting.
