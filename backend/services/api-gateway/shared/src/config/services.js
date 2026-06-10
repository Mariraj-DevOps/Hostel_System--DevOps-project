// Service registry and constants
export const SERVICES = {
  AUTH: 'http://auth-service:3002',
  USER: 'http://user-service:3003',
  HOSTEL: 'http://hostel-service:3004',
  ATTENDANCE_REPORTS: 'http://attendance-reports-service:3005',
  COMPLAINTS: 'http://complaints-service:3006',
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
