# Kubernetes Migration Guide & Root Cause Analysis

This document explains the root causes of the previous issues and provides a roadmap for migrating the Hostel System from Docker Compose to Kubernetes (K8s).

## 1. Root Cause Analysis

### The "Prisma Initialization" Error
*   **The Problem**: In a microservice architecture with a local `shared` package, each service (and the shared package itself) has its own `node_modules`. 
*   **The Conflict**: When a service imports code from the shared package, that code tries to find `@prisma/client` in its *own* `node_modules`. If `prisma generate` was only run in the service's directory, the shared package's version remained uninitialized.
*   **The Fix**: We unified the architecture by generating a **single Prisma Client** into a fixed location inside the `shared` package (`shared/src/generated-client`). Now, every service and middleware imports from this single source of truth.

### The 500 Internal Server Errors
*   **Database In-Sync**: The database was newly created by Docker and lacked the necessary tables.
*   **Missing Secrets**: The `JWT_SECRET` environment variable was missing from the service configurations, causing `jwt.sign()` to fail.oh luck

---

## 2. Kubernetes Migration Steps

### A. Core Architecture Changes
In K8s, services communicate via ClusterIP names rather than Docker Compose service names.

### B. Required K8s Resources

#### 1. Secrets & ConfigMaps
Define your sensitive data and configurations centrally.
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: hostel-secrets
type: Opaque
data:
  DATABASE_URL: <base64-encoded-url>
  JWT_SECRET: <base64-encoded-secret>
```

#### 2. Deployments (One per service)
Each service needs a Deployment. Ensure you use the Docker images built with the centralized Prisma strategy.
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: auth-service
spec:
  replicas: 1
  template:
    spec:
      containers:
      - name: auth-service
        image: your-registry/auth-service:v1
        envFrom:
        - secretRef:
            name: hostel-secrets
```

#### 3. Services (Internal Networking)
Each backend needs a Service to be reachable by the API Gateway.
```yaml
apiVersion: v1
kind: Service
metadata:
  name: auth-service
spec:
  selector:
    app: auth-service
  ports:
    - port: 3002
```

### C. Database Initialization in K8s
To handle migrations and seeding in K8s, use a **Job** or an **Init Container**.

**Example Initialization Job:**
```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: db-init
spec:
  template:
    spec:
      containers:
      - name: init
        image: your-registry/auth-service:v1
        command: ["npx", "prisma", "db", "push", "--schema=../../prisma/schema.prisma"]
      restartPolicy: OnFailure
```

## 3. Important Connections
- **Port Mapping**: Ensure your API Gateway environment variables point to the K8s service names (e.g., `AUTH_SERVICE_URL=http://auth-service:3002`).
- **Persistence**: Use a `PersistentVolumeClaim` (PVC) for the Postgres database to ensure data isn't lost on restart.
- **Ingress**: Use an Ingress Controller (like NGINX) to expose the Frontend (port 80) and API Gateway (port 3001) to the internet.

## 4. Why the Current Docker Build is Enough?
I have already executed `docker compose up -d --build` and initialized the database. Your local environment is fully synchronized. You **do not** need to rebuild unless you modify the source code further.
