/**
 * Application Configuration (FIXED + GATEWAY-COMPATIBLE)
 */

export const API_BASE =
  import.meta.env.VITE_API_BASE || 'http://api.local/api';

export const config = {
  api: {
    baseURL: API_BASE,
  },

  /**
   * IMPORTANT GATEWAY RULE:
   * All requests go through API Gateway:
   *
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

    students: {
      base: `${API_BASE}/students`,
      list: `${API_BASE}/students`,
      create: `${API_BASE}/students`,
      detail: (id: string) => `${API_BASE}/students/${id}`,
      update: (id: string) => `${API_BASE}/students/${id}`,
      delete: (id: string) => `${API_BASE}/students/${id}`,
      updatePassword: (id: string) => `${API_BASE}/students/${id}/password`,
    },

    wardens: {
      base: `${API_BASE}/wardens`,
      list: `${API_BASE}/wardens`,
      create: `${API_BASE}/wardens`,
      detail: (id: string) => `${API_BASE}/wardens/${id}`,
      update: (id: string) => `${API_BASE}/wardens/${id}`,
      delete: (id: string) => `${API_BASE}/wardens/${id}`,
      updatePassword: (id: string) => `${API_BASE}/wardens/${id}/password`,
    },

    hostels: {
      base: `${API_BASE}/hostels`,
      list: `${API_BASE}/hostels`,
      create: `${API_BASE}/hostels`,
      detail: (id: string) => `${API_BASE}/hostels/${id}`,
      update: (id: string) => `${API_BASE}/hostels/${id}`,
      delete: (id: string) => `${API_BASE}/hostels/${id}`,

      rooms: (id: string) => `${API_BASE}/hostels/${id}/rooms`,
      roomUpdate: (hostelId: string, roomId: string) =>
        `${API_BASE}/hostels/${hostelId}/rooms/${roomId}`,
      roomDelete: (hostelId: string, roomId: string) =>
        `${API_BASE}/hostels/${hostelId}/rooms/${roomId}`,
    },

    attendance: {
      base: `${API_BASE}/attendance`,
      list: `${API_BASE}/attendance`,
      mark: `${API_BASE}/attendance`,
    },

    reports: {
      base: `${API_BASE}/reports`,
      list: `${API_BASE}/reports`,
    },

    complaints: {
      base: `${API_BASE}/complaints`,
      list: `${API_BASE}/complaints`,
      create: `${API_BASE}/complaints`,
      updateStatus: (id: string) => `${API_BASE}/complaints/${id}/status`,
    },
  },
};

export default config;