// Service registry and constants
// Override with env vars in Kubernetes when Helm release names differ (e.g. auth-auth-service).
const serviceUrl = (envVar, host, port) =>
  process.env[envVar] || `http://${host}:${port}`;

export const SERVICES = {
  AUTH: serviceUrl('AUTH_SERVICE_URL', 'auth-service', 3002),
  USER: serviceUrl('USER_SERVICE_URL', 'user-service', 3003),
  HOSTEL: serviceUrl('HOSTEL_SERVICE_URL', 'hostel-service', 3004),
  ATTENDANCE_REPORTS: serviceUrl('ATTENDANCE_REPORTS_SERVICE_URL', 'attendance-reports-service', 3005),
  COMPLAINTS: serviceUrl('COMPLAINTS_SERVICE_URL', 'complaints-service', 3006),
};

export const PORTS = {
  API_GATEWAY: 3001,
  AUTH_SERVICE: 3002,
  USER_SERVICE: 3003,
  HOSTEL_SERVICE: 3004,
  ATTENDANCE_REPORTS_SERVICE: 3005,
  COMPLAINTS_SERVICE: 3006,
};

export const SERVICE_ROUTES = {
  '/api/auth': SERVICES.AUTH,
  '/api/students': SERVICES.USER,
  '/api/wardens': SERVICES.USER,
  '/api/hostels': SERVICES.HOSTEL,
  '/api/attendance': SERVICES.ATTENDANCE_REPORTS,
  '/api/reports': SERVICES.ATTENDANCE_REPORTS,
  '/api/complaints': SERVICES.COMPLAINTS,
};
