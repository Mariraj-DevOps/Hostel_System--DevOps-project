// backend/services/api-gateway/server.js
import express from 'express';
import cors from 'cors';
import { createProxyMiddleware } from 'http-proxy-middleware';
// Import config only — avoids loading Prisma from the shared package barrel export
import { SERVICES, PORTS } from '@hostel/shared/src/config/services.js';

const app = express();
const PORT = PORTS.API_GATEWAY;

// Middleware — do NOT use express.json() here; it consumes the request body
// and breaks POST/PUT proxying to upstream services.
app.use(cors());

/**
 * Health check
 */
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
    },
  });
});

/**
 * Proxy factory with path rewriting.
 * External paths (/api/auth/login) are rewritten to each service's internal routes (/login).
 */
const createProxy = (pathFilter, target, pathRewrite) => {
  return createProxyMiddleware({
    pathFilter,
    target,
    changeOrigin: true,
    pathRewrite,
    onError: (err, req, res) => {
      console.error(`Proxy error [${pathFilter}] -> ${target}:`, err.message);
      res.status(503).json({
        error: 'Service unavailable',
        message: err.message,
      });
    },
  });
};

/**
 * Gateway routes -> upstream services
 */
app.use(createProxy('/api/auth', SERVICES.AUTH, { '^/api/auth': '' }));
app.use(createProxy('/api/students', SERVICES.USER, { '^/api/students': '/students' }));
app.use(createProxy('/api/wardens', SERVICES.USER, { '^/api/wardens': '/wardens' }));
app.use(createProxy('/api/hostels', SERVICES.HOSTEL, { '^/api/hostels': '' }));
app.use(createProxy('/api/attendance', SERVICES.ATTENDANCE_REPORTS, { '^/api/attendance': '/attendance' }));
app.use(createProxy('/api/reports', SERVICES.ATTENDANCE_REPORTS, { '^/api/reports': '/reports' }));
app.use(createProxy('/api/complaints', SERVICES.COMPLAINTS, { '^/api/complaints': '' }));

/**
 * 404 handler (fallback)
 */
app.use((req, res) => {
  res.status(404).json({
    error: 'API Gateway Route not found',
    path: req.originalUrl,
  });
});

/**
 * Error handler
 */
app.use((error, req, res, next) => {
  console.error('API Gateway error:', error);
  res.status(500).json({
    error: 'API Gateway error',
    message: error.message,
  });
});

/**
 * Start server
 */
app.listen(PORT, () => {
  console.log(`🚀 API Gateway running on port ${PORT}`);
  console.log('Services:');
  console.log(`  Auth Service: ${SERVICES.AUTH}`);
  console.log(`  User Service: ${SERVICES.USER}`);
  console.log(`  Hostel Service: ${SERVICES.HOSTEL}`);
  console.log(`  Attendance Service: ${SERVICES.ATTENDANCE_REPORTS}`);
  console.log(`  Complaints Service: ${SERVICES.COMPLAINTS}`);
});

process.on('SIGINT', () => {
  console.log('API Gateway shutting down...');
  process.exit(0);
});
