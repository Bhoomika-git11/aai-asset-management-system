import './config/env.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase, saveDb, getOne } from './config/database.js';
import { initializeSchema } from './config/schema.js';
import { runSeeding } from './seeds/seed.js';
import { generalLimiter } from './middleware/rateLimiter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import authRoutes from './routes/auth.js';
import assetRoutes from './routes/assets.js';
import employeeRoutes from './routes/employees.js';
import dashboardRoutes from './routes/dashboard.js';
import departmentRoutes from './routes/departments.js';
import categoryRoutes from './routes/categories.js';
import requestRoutes from './routes/requests.js';
import notificationRoutes from './routes/notifications.js';
import reportRoutes from './routes/reports.js';
import searchRoutes from './routes/search.js';
import aiRoutes from './routes/ai.js';
import approvalRoutes from './routes/approvals.js';
import importRoutes from './routes/imports.js';

const app = express();

// Security middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(generalLimiter);

// Health check
app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, message: 'AAI Asset Intelligence Platform API is running', timestamp: new Date().toISOString() });
});

// Mount routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/assets', assetRoutes);
app.use('/api/v1/employees', employeeRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/departments', departmentRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/requests', requestRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/search', searchRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/approvals', approvalRoutes);
app.use('/api/v1/imports', importRoutes);

// Serve static assets in production
if (process.env.NODE_ENV === 'production') {
  const clientDistPath = path.resolve(__dirname, '../client/dist');
  app.use(express.static(clientDistPath));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return next();
    }
    res.sendFile(path.resolve(clientDistPath, 'index.html'));
  });
}

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found` });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error',
  });
});

// Start server
async function startServer() {
  try {
    const db = await initDatabase();
    console.log('✅ Database initialized');

    initializeSchema(db);
    console.log('✅ Schema created');

    // Auto-seed if database is empty (important for ephemeral hosted environments like Render)
    try {
      const userCount = getOne('SELECT COUNT(*) as count FROM users');
      if (!userCount || userCount.count === 0) {
        console.log('🔄 Database is empty, auto-seeding starting...');
        runSeeding();
      } else {
        console.log(`✅ Database contains ${userCount.count} users`);
      }
    } catch (err) {
      console.error('⚠️ Auto-seeding check failed:', err.message);
    }

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`\n🚀 AAI Asset Intelligence Platform API`);
      console.log(`   Server running on http://localhost:${PORT}`);
      console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`   CORS Origin: ${process.env.CORS_ORIGIN || 'http://localhost:5173'}\n`);
    });

    // Save database to disk every 30 seconds
    setInterval(() => {
      try { saveDb(); } catch (e) { console.error('DB save error:', e.message); }
    }, 30000);

    // Save on exit
    process.on('SIGINT', () => { saveDb(); process.exit(0); });
    process.on('SIGTERM', () => { saveDb(); process.exit(0); });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
