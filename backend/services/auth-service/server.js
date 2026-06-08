import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import { PORTS } from '@hostel/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const authRoutes = (await import('./routes/auth.js')).default;
const app = express();
const PORT = PORTS.AUTH_SERVICE;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'Auth Service',
    timestamp: new Date().toISOString() 
  });
});

// Routes
app.use('/', authRoutes);

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Auth Service error:', error);
  res.status(500).json({ error: 'Internal server error', message: error.message });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🔐 Auth Service running on port ${PORT}`);
});

process.on('SIGINT', async () => {
  console.log('Auth Service shutting down...');
  process.exit(0);
});
