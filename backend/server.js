require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { registerNotificationListeners } = require('./listeners/notificationListener');

const authRoutes = require('./routes/authRoutes');
const hubRoutes = require('./routes/hubRoutes');
const parcelRoutes = require('./routes/parcelRoutes');

const app = express();

// Register EventEmitter listeners once at startup
registerNotificationListeners();

// Mandatory middleware execution order:
// 1. requestLogger (applied before CORS so OPTIONS preflight requests are also logged)
app.use(requestLogger);

// 2. Global CORS configuration & JSON body parser
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    exposedHeaders: ['X-Cache']
  })
);
app.use(express.json());

// 3. API routers
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hubs', hubRoutes);
app.use('/api/v1/parcels', parcelRoutes);

// 4. 404 handler
app.use(notFoundHandler);

// 5. Global error handler (registered last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`SwiftParcel backend running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
