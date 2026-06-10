/**
 * Application Configuration
 */

export const API_BASE =
  import.meta.env.VITE_API_BASE || 'http://api.local/api';

export const config = {
  api: {
    baseURL: API_BASE,
  },

  // IMPORTANT:
  // In microservices + gateway architecture,
  // frontend should NOT call services directly
  services: {
    gateway: API_BASE,
    auth: API_BASE,
    users: API_BASE,
    hostels: API_BASE,
    attendanceReports: API_BASE,
    complaints: API_BASE,
  },
};

export default config;