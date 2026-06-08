import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import { PORTS } from '@hostel/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const hostelRoutes = (await import('./routes/hostels.js')).default;
const app = express();
const PORT = PORTS.HOSTEL_SERVICE;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'Hostel Service', timestamp: new Date().toISOString() });
});

app.use('/', hostelRoutes);

app.use((error, req, res, next) => {
  console.error('Hostel Service error:', error);
  res.status(500).json({ error: 'Internal server error', message: error.message });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`🏨 Hostel Service running on port ${PORT}`);
});

process.on('SIGINT', () => {
  console.log('Hostel Service shutting down...');
  process.exit(0);
});
