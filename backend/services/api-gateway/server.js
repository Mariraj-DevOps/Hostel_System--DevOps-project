// backend/services/api-gateway/server.js
import express from 'express';
import cors from 'cors';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { SERVICES, PORTS, SERVICE_ROUTES } from '@hostel/shared';

const app = express();
const PORT = PORTS.API_GATEWAY;

// Middleware
app.use(cors());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'API Gateway',
    timestamp: new Date().toISOString(),
    services: {
      auth: `${SERVICES.AUTH}/health`,
      user: `${SERVICES.USER}/health`,
      hostel: `${SERVICES.HOSTEL}/health`,
      attendance_reports: `${SERVICES.ATTENDANCE_REPORTS}/health`,
      complaints: `${SERVICES.COMPLAINTS}/health`,
    }
  });
});

// Route proxy factory
const createProxy = (pathFilter, target, rewritePrefix) => {
  return createProxyMiddleware({
    pathFilter,
    target,
    changeOrigin: true,
    pathRewrite: {
      [`^${rewritePrefix}`]: '',
    },
    onError: (err, req, res) => {
      console.error(`Proxy error for ${target}:`, err);
      res.status(503).json({ 
        error: 'Service unavailable',
        message: err.message 
      });
    },
  });
};

// Setup routes
app.use(createProxy('/api/auth', SERVICES.AUTH, '/api/auth'));
app.use(createProxy('/api/students', SERVICES.USER, '/api'));
app.use(createProxy('/api/wardens', SERVICES.USER, '/api'));
app.use(createProxy('/api/hostels', SERVICES.HOSTEL, '/api/hostels'));
app.use(createProxy('/api/attendance', SERVICES.ATTENDANCE_REPORTS, '/api'));
app.use(createProxy('/api/reports', SERVICES.ATTENDANCE_REPORTS, '/api'));
app.use(createProxy('/api/complaints', SERVICES.COMPLAINTS, '/api/complaints'));

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('API Gateway error:', error);
  res.status(500).json({ 
    error: 'API Gateway error', 
    message: error.message 
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'API Gateway Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 API Gateway running on port ${PORT}`);
  console.log(`Services:`);
  console.log(`  Auth Service: ${SERVICES.AUTH}`);
  console.log(`  User Service: ${SERVICES.USER}`);
  console.log(`  Hostel Service: ${SERVICES.HOSTEL}`);
  console.log(`  Attendance & Reports Service: ${SERVICES.ATTENDANCE_REPORTS}`);
  console.log(`  Complaints Service: ${SERVICES.COMPLAINTS}`);
});

process.on('SIGINT', () => {
  console.log('API Gateway shutting down...');
  process.exit(0);
});
