#!/usr/bin/env node
/**
 * Microservices Orchestrator
 * Starts all microservices in parallel
 * 
 * Usage: node orchestrate.js
 * Or via npm: npm run dev:services
 */

import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const services = [
  {
    name: 'API Gateway',
    path: './services/api-gateway',
    port: 3001,
    emoji: '🚀'
  },
  {
    name: 'Auth Service',
    path: './services/auth-service',
    port: 3002,
    emoji: '🔐'
  },
  {
    name: 'User Service',
    path: './services/user-service',
    port: 3003,
    emoji: '👥'
  },
  {
    name: 'Hostel Service',
    path: './services/hostel-service',
    port: 3004,
    emoji: '🏨'
  },
  {
    name: 'Attendance & Reports',
    path: './services/attendance-reports-service',
    port: 3005,
    emoji: '📊'
  },
  {
    name: 'Complaints Service',
    path: './services/complaints-service',
    port: 3006,
    emoji: '💬'
  }
];

const processes = [];
let allStarted = false;

console.log('\n╔════════════════════════════════════════════════╗');
console.log('║   Starting Hostel Management Microservices    ║');
console.log('╚════════════════════════════════════════════════╝\n');

function startService(service) {
  return new Promise((resolve) => {
    console.log(`${service.emoji} Starting ${service.name}...`);

    const child = spawn('npm', ['run', 'dev'], {
      cwd: path.join(__dirname, service.path),
      stdio: 'inherit',
      shell: true,
      env: {
        ...process.env,
        NODE_ENV: 'development'
      }
    });

    processes.push(child);

    child.on('error', (error) => {
      console.error(`✗ ${service.name} failed to start:`, error.message);
    });

    child.on('close', (code) => {
      if (code !== 0 && allStarted) {
        console.error(`✗ ${service.name} exited with code ${code}`);
      }
    });

    // Give each service time to start
    setTimeout(resolve, 1000);
  });
}

async function startAllServices() {
  try {
    // Start services sequentially with delays
    for (const service of services) {
      await startService(service);
    }

    allStarted = true;

    console.log('\n╔════════════════════════════════════════════════╗');
    console.log('║        ✓ All Services Started                 ║');
    console.log('╠════════════════════════════════════════════════╣');
    services.forEach(s => {
      console.log(`║ ${s.emoji} ${s.name.padEnd(40)} : ${s.port} ║`);
    });
    console.log('╠════════════════════════════════════════════════╣');
    console.log('║ Frontend will run on port 5173                 ║');
    console.log('║ API Gateway available at: http://localhost:3001║');
    console.log('╚════════════════════════════════════════════════╝\n');

  } catch (error) {
    console.error('Error starting services:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\nShutting down all services...');
  processes.forEach(p => {
    try {
      p.kill('SIGTERM');
    } catch (e) {
      // Process already killed
    }
  });
  setTimeout(() => process.exit(0), 1000);
});

process.on('SIGTERM', () => {
  processes.forEach(p => {
    try {
      p.kill('SIGTERM');
    } catch (e) {
      // Process already killed
    }
  });
  process.exit(0);
});

// Start all services
startAllServices();
