import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import { PORTS } from '@hostel/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const studentRoutes = (await import('./routes/students.js')).default;
const wardenRoutes = (await import('./routes/wardens.js')).default;
const app = express();
const PORT = PORTS.USER_SERVICE;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'User Service',
    timestamp: new Date().toISOString() 
  });
});

// Routes
app.use('/students', studentRoutes);
app.use('/wardens', wardenRoutes);

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('User Service error:', error);
  res.status(500).json({ error: 'Internal server error', message: error.message });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`👥 User Service running on port ${PORT}`);
});

process.on('SIGINT', async () => {
  console.log('User Service shutting down...');
  process.exit(0);
});
