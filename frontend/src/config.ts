/**
 * Application Configuration
 */

// Default /api = same-origin via nginx proxy (hostel.local/api → api-gateway).
// Override at build time: VITE_API_BASE=http://api.local/api
export const API_BASE =
  import.meta.env.VITE_API_BASE || '/api';

export const config = {
  api: {
    baseURL: API_BASE,
  },

  /**
   * IMPORTANT:
   * API Gateway routes:
   * /api/auth → Auth Service
   * /api/students → User Service
   * /api/wardens → User Service
   * /api/hostels → Hostel Service
   * /api/attendance → Attendance Service
   * /api/reports → Reports Service
   * /api/complaints → Complaints Service
   */

  services: {
    gateway: API_BASE,

    auth: {
      base: `${API_BASE}/auth`,
      login: `${API_BASE}/auth/login`,
      register: `${API_BASE}/auth/register`,
      logout: `${API_BASE}/auth/logout`,
      me: `${API_BASE}/auth/me`,
    },

    users: {
      base: `${API_BASE}/students`,
    },

    wardens: {
      base: `${API_BASE}/wardens`,
    },

    hostels: {
      base: `${API_BASE}/hostels`,
    },

    attendanceReports: {
      base: `${API_BASE}/attendance`,
      reports: `${API_BASE}/reports`,
    },

    complaints: {
      base: `${API_BASE}/complaints`,
    },
  },
};

export default config;