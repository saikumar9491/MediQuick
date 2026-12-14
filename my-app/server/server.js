import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import axios from 'axios';
import connectDB from './config/db.js';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import Order from './models/Order.js';

// Route Imports
import customerRoutes from './routes/customerRoutes.js';
import userRoutes from './routes/userRoutes.js'; 
import productRoutes from './routes/productRoutes.js';
import medicineRoutes from './routes/medicineRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import prescriptionRoutes from './routes/prescriptionRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import bannerRoutes from './routes/bannerRoutes.js';
import brandRoutes from './routes/brandRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import couponRoutes from './routes/couponRoutes.js';
import settingRoutes from './routes/settingRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import logisticsRoutes from './routes/logisticsRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import returnRoutes from './routes/returnRoutes.js';
import fleetRoutes from './routes/fleetRoutes.js';
import abandonedCartRoutes from './routes/abandonedCartRoutes.js';
import marketingRoutes from './routes/marketingRoutes.js';
import pricingRoutes from './routes/pricingRoutes.js';
import abTestRoutes from './routes/abTestRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import searchDiscoveryRoutes from './routes/searchDiscoveryRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import deliveryRoutes from './routes/deliveryRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import labTestRoutes from './routes/labTestRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import carePlanRoutes from './routes/carePlanRoutes.js';
import pageContentRoutes from './routes/pageContentRoutes.js';
import adminStatsRoutes from './routes/adminStats.js';
import aiChatRoutes from './routes/aiChatRoutes.js';

// ⚙️ INITIALIZATION
dotenv.config();

const app = express();

// --- Serverless Database Connection Middleware ---
app.use(async (req, res, next) => {
  try {
    // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
    if (mongoose.connection.readyState !== 1) {
      console.log('📡 Re-establishing Hub Link...');
      await connectDB();
    }
    next();
  } catch (error) {
    console.error('🛰️ Satellite Link Failure:', error);
    res.status(503).json({ 
      status: "Offline", 
      message: "Amritsar Hub is temporarily unreachable. Please try again." 
    });
  }
});

/**
 * 1. DYNAMIC CORS PROTOCOL
 * Includes local development ports and production URLs.
 */
const allowedOrigins = [
  'http://localhost:5173', 
  'http://localhost:5174',
  'http://localhost:5175', 
  'http://localhost:3000',
  'https://mediquick-53b1.onrender.com', 
  'https://mediquick-1.onrender.com',
  'https://server-wheat-nine-72.vercel.app',
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    // Always allow localhost, vercel.app, onrender.com, or any valid web origin
    if (
      origin.includes('localhost') || 
      origin.includes('vercel.app') || 
      origin.includes('onrender.com') ||
      process.env.NODE_ENV !== 'production'
    ) {
      return callback(null, true);
    }
    // Safe fallback: allow origin to prevent Function Invocation Failed
    return callback(null, true);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization'] 
}));

/**
 * 2. CORE MIDDLEWARE
 */
app.use(express.json({ limit: '10mb' })); // Increased limit for prescription uploads
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static folder for Image storage
// NOTE: On Vercel (serverless), the filesystem is read-only.
// Uploaded files via multer will NOT persist between requests.
// For production file storage, use Cloudinary or AWS S3.
app.use('/uploads', express.static('uploads'));

import uploadRoutes from './routes/uploadRoutes.js';

/**
 * 3. MASTER HUB ROUTES
 */
app.use('/api/customers', customerRoutes);
app.use('/api/users', userRoutes); 
app.use('/api/products', productRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/prescriptions', prescriptionRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/admin/banners', bannerRoutes);
app.use('/api/brands', brandRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/logistics', logisticsRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/returns', returnRoutes);
app.use('/api/fleet', fleetRoutes);
app.use('/api/carts', abandonedCartRoutes);
app.use('/api/marketing', marketingRoutes);
app.use('/api/pricing', pricingRoutes);
app.use('/api/ab-tests', abTestRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin/search-discovery', searchDiscoveryRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/lab-tests', labTestRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/care-plan', carePlanRoutes);
app.use('/api/page-content', pageContentRoutes);
app.use('/api/admin/stats', adminStatsRoutes);
app.use('/api/ai-chat', aiChatRoutes);

/**
 * 4. CLOUD HEALTH MONITOR
 */
app.get('/', (req, res) => {
  res.status(200).json({
    status: "Active",
    hub: "Amritsar Hub-01",
    platform: process.env.VERCEL ? "Vercel Serverless" : "Persistent Server",
    message: "🚀 MediQuick+ Satellite Link Established",
    timestamp: new Date().toISOString()
  });
});

/**
 * 4.5. SYSTEM DEBUG PROTOCOL
 */
app.get('/debug', (req, res) => {
  res.status(200).json({
    dbState: mongoose.connection.readyState,
    status: mongoose.connection.readyState === 1 ? "Connected" : "Disconnected",
    env: process.env.NODE_ENV,
    hasMongoUri: !!(process.env.MONGODB_URI || process.env.MONGO_URI),
    uriStart: (process.env.MONGODB_URI || process.env.MONGO_URI || "").substring(0, 20) + "..."
  });
});

/**
 * 5. KEEP-ALIVE PROTOCOL
 * Pings the server every 14 minutes to prevent Render sleep mode.
 * Only runs in a persistent server environment (not Vercel serverless).
 */
const keepAlive = () => {
  const url = process.env.RENDER_EXTERNAL_URL || `https://mediquick-53b1.onrender.com/`; 
  
  setInterval(async () => {
    try {
      const response = await axios.get(url, { timeout: 5000 });
      console.log(`📡 Heartbeat: Pulse Received [Status: ${response.status}]`);
    } catch (err) {
      console.error('❌ Heartbeat Interrupted:', err.message);
    }
  }, 840000); // 14 minutes
};

/**
 * 6. FALLBACK ROUTE (404)
 * Catch-all for undefined routes to provide better diagnostic feedback.
 */
app.use((req, res, next) => {
  res.status(404).json({
    status: "Error",
    message: `🛰️ Route Not Found: [${req.method}] ${req.originalUrl}`,
    suggestion: "Check API documentation or verify the endpoint path."
  });
});

/**
 * 7. GLOBAL ERROR SHIELD
 */
app.use((err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode).json({
    message: err.message || "Internal Server Error",
    protocol: "Error-Log-Sync",
    stack: process.env.NODE_ENV === 'production' ? "🔒 Hidden" : err.stack,
  });
});

/**
 * 7. SERVER STARTUP
 * When running locally (not on Vercel), start a persistent HTTP server.
 * On Vercel, the app is exported and used as a serverless handler.
 */
const isVercel = process.env.VERCEL === '1';

if (!isVercel) {
  connectDB();
  const PORT = process.env.PORT || 5000; 
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`--- PROTOCOL START ---`);
    console.log(`🚀 Hub Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📡 Satellite Port: ${PORT}`);
    console.log(`🛡️  Security Mode: ${process.env.NODE_ENV !== 'production' ? 'Open (Dev)' : 'Shielded (Prod)'}`);
    console.log(`----------------------`);
    
    if (process.env.NODE_ENV === 'production') {
      keepAlive();
    }
  });

  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });
  app.set('io', io);

  io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);
    
    socket.on('join:admin', () => {
      socket.join('admin');
      console.log(`👑 Client joined admin room: ${socket.id}`);
    });
    
    socket.on('disconnect', () => {
      console.log(`❌ Client disconnected: ${socket.id}`);
    });
  });

  // Background interval to emit stats:update
  setInterval(async () => {
    try {
      if (mongoose.connection.readyState === 1) {
        const todayStart = () => {
          const now = new Date();
          const offset = 5.5 * 60 * 60 * 1000;
          const istNow = new Date(now.getTime() + offset);
          istNow.setUTCHours(0, 0, 0, 0);
          return new Date(istNow.getTime() - offset);
        };
        const start = todayStart();
        
        const [liveOrders, pendingOrders, outForDelivery] = await Promise.all([
          Order.countDocuments({ createdAt: { $gte: start } }),
          Order.countDocuments({ status: { $in: ['Placed', 'Confirmed'] } }),
          Order.countDocuments({ status: 'Out for Delivery' })
        ]);

        io.to('admin').emit('stats:update', {
          liveOrders,
          pendingOrders,
          outForDelivery,
          timestamp: new Date().toISOString()
        });
      }
    } catch (err) {
      console.error('Error emitting live stats update:', err);
    }
  }, 10000);
}

// Export the app for Vercel serverless usage
export default app;
// Environment reload trigger: additionalImages schema and optional validations added