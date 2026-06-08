# 🏗️ Hostel Management System - Microservices Architecture

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           FRONTEND (React + TypeScript)                         │
│                          http://localhost:5173                                  │
│                                    ↓                                            │
│                      All requests through API_BASE                              │
│                    (http://localhost:3001/api)                                  │
└────────────────────────────────────┬────────────────────────────────────────────┘
                                     │
                                     ↓
┌─────────────────────────────────────────────────────────────────────────────────┐
│                   API GATEWAY (Express.js)                                      │
│                    http://localhost:3001                                        │
│                                                                                 │
│  Routes incoming requests to appropriate microservice                          │
│  - Centralized entry point                                                     │
│  - HTTP Proxy middleware (express-http-proxy)                                  │
│  - Token forwarding for authentication                                         │
│  - Error handling and health checks                                            │
└────────────────────────────────────┬────────────────────────────────────────────┘
                    │
        ┌───────────┼───────────┬─────────────┬──────────────┬─────────────┐
        │           │           │             │              │             │
        ↓           ↓           ↓             ↓              ↓             ↓
    ┌───────┐  ┌────────┐  ┌──────────┐ ┌──────────┐ ┌────────────┐ ┌──────────┐
    │ Auth  │  │ User   │  │ Hostel   │ │Attendance│ │ Complaints │ │  Logs   │
    │Srv    │  │Service │  │ Service  │ │ & Reports│ │ Service    │ │(optional)
    │(3002) │  │(3003)  │  │ (3004)   │ │ (3005)   │ │  (3006)    │ │         │
    └───┬───┘  └────┬───┘  └────┬─────┘ └────┬─────┘ └──────┬─────┘ └─────────┘
        │           │           │            │              │
        │           │           │            │              │
        │      ┌────────────────┼────────────┼──────────────┘
        │      │                │            │
        │      ↓                ↓            ↓
        │   Students       Hostels     Attendance
        │   Wardens       & Rooms      & Reports
        │   Logins        Management   Complaints
        │                  Data
        └────────────────────────────────────┐
                                             │
                                             ↓
                    ┌────────────────────────────────────┐
                    │  Shared Prisma Database            │
                    │  (PostgreSQL/MySQL)                │
                    │                                    │
                    │ Shared Models:                     │
                    │ - User (authentication)            │
                    │ - Student                          │
                    │ - Warden                           │
                    │ - Hostel                           │
                    │ - Room                             │
                    │ - Attendance                       │
                    │ - Complaint                        │
                    └────────────────────────────────────┘
```

## Service Responsibilities

### 🔐 Auth Service (Port 3002)
**Handles:** Authentication & user verification
- User login and token generation (JWT)
- User profile retrieval
- Token validation (via shared middleware)

**Routes:**
- `POST /login` - Authenticate user
- `GET /me` - Get current user profile

---

### 👥 User Service (Port 3003)
**Handles:** User management (Students & Wardens)
- Student CRUD operations
- Warden CRUD operations
- Password management
- Role-based access control

**Routes:**
- `GET /students` - List students (with role-based filtering)
- `POST /students` - Create student (Admin only)
- `PUT /students/{id}` - Update student (Admin only)
- `DELETE /students/{id}` - Delete student (Admin only)
- `PUT /students/{id}/password` - Change password (Admin only)
- `GET /wardens` - List wardens (Admin only)
- `POST /wardens` - Create warden (Admin only)
- `PUT /wardens/{id}` - Update warden (Admin only)
- `DELETE /wardens/{id}` - Delete warden (Admin only)
- `PUT /wardens/{id}/password` - Change password (Admin only)

---

### 🏨 Hostel Service (Port 3004)
**Handles:** Hostel and room management
- Hostel CRUD operations
- Room CRUD operations within hostels
- Room capacity management
- Hostel information retrieval

**Routes:**
- `GET /` - List all hostels
- `POST /` - Create hostel (Admin only)
- `PUT /{id}` - Update hostel (Admin only)
- `DELETE /{id}` - Delete hostel (Admin only)
- `GET /{id}/rooms` - List rooms in hostel
- `POST /{id}/rooms` - Create room (Admin only)
- `PUT /{hostelId}/rooms/{roomId}` - Update room (Admin only)
- `DELETE /{hostelId}/rooms/{roomId}` - Delete room (Admin only)

---

### 📊 Attendance & Reports Service (Port 3005)
**Handles:** Attendance tracking and report generation
- Attendance record management
- Attendance marking (for Admin/Warden)
- Attendance summaries
- Hostel-wise reports
- Attendance analytics

**Routes:**
- `GET /attendance` - Get attendance records (with role-based filtering)
- `POST /attendance` - Mark attendance (Admin/Warden only)
- `GET /attendance/summary` - Get attendance summary
- `GET /reports/hostels` - Hostel-wise reports (Admin only)
- `GET /reports/attendance` - Attendance analytics (Admin only)

---

### 💬 Complaints Service (Port 3006)
**Handles:** Complaint management and tracking
- Complaint filing (by students)
- Complaint status updates (by Admin/Warden)
- Complaint history and retrieval
- Role-based complaint filtering

**Routes:**
- `GET /` - List complaints (role-based filtering)
- `POST /` - File complaint (Student only)
- `PATCH /{id}/status` - Update complaint status (Admin/Warden only)

---

## Shared Components

### Authentication Middleware
**Location:** `backend/shared/middleware/auth.js`

Functions:
- `authenticateToken` - Validates JWT tokens
- `requireRole(roles)` - Enforces role-based access
- `requireAdmin` - Admin-only endpoint protection
- `requireAdminOrWarden` - Admin or Warden endpoint protection

### Service Configuration
**Location:** `backend/shared/config/services.js`

Contains:
- Service URLs and ports
- Service routing configuration
- Constants for all services

### Utilities
**Location:** `backend/shared/utils/service-utils.js`

Functions:
- `callService()` - Make requests between services
- `formatError()` - Standardize error responses

---

## Data Flow Examples

### 1️⃣ Student Login Flow
```
Frontend sends login request
        ↓
API Gateway routes to Auth Service (3002)
        ↓
Auth Service validates credentials
        ↓
Returns JWT token
        ↓
Frontend stores token + user data
        ↓
Subsequent requests include token in Authorization header
```

### 2️⃣ Mark Attendance Flow
```
Frontend sends attendance marking request
        ↓
API Gateway routes to Attendance Service (3005)
        ↓
Service receives request with Authorization header
        ↓
Middleware validates JWT token
        ↓
Service checks user role (must be Admin/Warden)
        ↓
Service updates attendance in shared database
        ↓
Returns updated attendance record
```

### 3️⃣ Get Students with Role-Based Filtering
```
Frontend requests students list
        ↓
API Gateway routes to User Service (3003)
        ↓
Service receives request with token & role in decoded JWT
        ↓
Service applies role-based filtering:
  - Student: sees only their own record
  - Admin: sees all students (or filtered by hostel)
  - Warden: sees students from their assigned hostel
        ↓
Returns filtered results
```

---

## Communication Between Services

Services **do not** call each other directly (independent operation).
- Each service operates on the shared database
- Frontend orchestrates multi-service operations
- Future enhancement: Implement message queue (RabbitMQ/Kafka) for event-driven communication

---

## Security Measures

✅ **JWT Token-Based Authentication**
- Tokens include user ID and role
- Shared secret across all services (JWT_SECRET environment variable)
- 24-hour token expiry

✅ **Role-Based Access Control (RBAC)**
- Three roles: ADMIN, WARDEN, STUDENT
- Endpoints enforce role requirements
- Each service validates authorization independently

✅ **CORS Protection**
- All services have CORS enabled
- Frontend can safely communicate with API Gateway

✅ **Input Validation**
- Each endpoint validates required fields
- Database constraints prevent invalid data

---

## Deployment Considerations

### Containerization (Docker)
Each service can be containerized:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3002
CMD ["npm", "start"]
```

### Scaling
- Services can be replicated behind load balancer
- Use environment variables for dynamic port configuration
- Database connection pooling for multiple instances

### Service Discovery
- Services register/deregister with service registry (future)
- API Gateway can load-balance multiple instances

### Monitoring & Logging
- Centralized logging (ELK stack or similar)
- Performance monitoring per service
- Health check endpoints for automated recovery

---

## Technologies Used

| Layer | Technology |
|-------|-----------|
| Frontend | React, TypeScript, Vite |
| API Gateway | Express.js, express-http-proxy |
| Microservices | Node.js, Express.js |
| Database | Prisma ORM, PostgreSQL/MySQL |
| Authentication | JWT, bcrypt |
| Communication | HTTP/REST |

---

## Future Enhancements

- [ ] Implement event-driven communication (message queues)
- [ ] Add API versioning (v1, v2, etc.)
- [ ] Service-to-service authentication (mTLS)
- [ ] Distributed tracing and logging
- [ ] GraphQL API option
- [ ] Rate limiting and throttling
- [ ] Caching layer (Redis)
- [ ] Database read replicas
- [ ] Horizontal scaling with load balancing
- [ ] CI/CD pipeline
- [ ] Kubernetes deployment

---

## Quick Links

- 📖 **Setup Guide:** See [MICROSERVICES_GUIDE.md](./MICROSERVICES_GUIDE.md)
- ⚡ **Quick Start:** See [QUICK_REFERENCE.md](./QUICK_REFERENCE.md)
- 📋 **Original README:** See [README.md](./README.md)
