const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const { connectDB } = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const { checkOverdueInstallments } = require('./services/overdueService');

dotenv.config();

const app = express();

// Middleware
app.use(cors({
  origin: '*',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    timestamp: new Date(),
    service: 'Loan Management System API',
    uptime: process.uptime()
  });
});

// Route Mounts
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/customers', require('./routes/customerRoutes'));
app.use('/api/loan-types', require('./routes/loanTypeRoutes'));
app.use('/api/applications', require('./routes/applicationRoutes'));
app.use('/api/loans', require('./routes/loanRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/tickets', require('./routes/ticketRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/audit', require('./routes/auditRoutes'));
app.use('/api/settings', require('./routes/settingRoutes'));

// 404 Handler
app.use((req, res, next) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// Central Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

let server;
let overdueTimer;
if (process.env.NODE_ENV !== 'test' && require.main === module) {
  connectDB().then(() => {
    server = app.listen(PORT, () => {
      console.log(`[Server] Loan Management System backend running on port ${PORT}`);
      console.log(`[Server] Environment: ${process.env.NODE_ENV || 'development'}`);

      overdueTimer = setInterval(() => {
        checkOverdueInstallments().catch((e) => console.error('[Cron] Overdue check error:', e.message));
      }, 30 * 60 * 1000);
      if (overdueTimer.unref) overdueTimer.unref();
    });

    const shutdown = (signal) => {
      console.log(`[Server] ${signal} received. Closing LMS server...`);
      if (overdueTimer) clearInterval(overdueTimer);
      if (server) server.close(() => process.exit(0));
    };
    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
  }).catch((err) => {
    console.error('[Server] Fatal startup error:', err);
  });
}

module.exports = app;
