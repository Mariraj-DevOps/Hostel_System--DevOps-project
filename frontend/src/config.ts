/**
 * Application Configuration
 * Centralized configuration for API endpoints and other constants
 * 
 * In microservices architecture, all requests go through the API Gateway at port 3001
 * The gateway routes requests to individual services
 */

export const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3001/api';

export const config = {
  api: {
    baseURL: API_BASE,
  },
  services: {
    gateway: 'http://localhost:3001',
    auth: 'http://localhost:3002',
    users: 'http://localhost:3003',
    hostels: 'http://localhost:3004',
    attendanceReports: 'http://localhost:3005',
    complaints: 'http://localhost:3006',
  },
};

export default config;
