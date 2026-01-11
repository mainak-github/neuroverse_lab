const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const http = require('http'); // Add this
const { Server } = require('socket.io'); // Add this
dotenv.config();

const db = require('./config/database.config');

// Import routes
const doctorRoutes = require('./src/routes/doctorRoutes');
const userRoutes = require('./src/routes/userRoutes');
const adminRoutes = require('./src/routes/adminRoutes');
const adminTestRoutes = require('./src/routes/testRoutes');
const hospitalRoute = require('./src/routes/hospitalRoutes');
const userTests = require('./src/routes/userTestsRoutes');
const userDoctorsLists = require('./src/routes/usersDoctorsListsRoutes');
const adminOverviewRoutes = require('./src/routes/admin.overview.route');
const blogRoutes = require('./src/routes/blog.routes');
const userHospitalRoutes = require('./src/routes/user.hospital.routes');
const hospitalTestRoutes = require('./src/routes/hospitalTest.routes');
const hospitalDoctorRoutes = require('./src/routes/hospitalDoctor.routes');
const userAppointmentsRouter = require('./src/routes/userAppointmentsRoutes');
const doctorAppointmentsRoutes = require('./src/routes/doctorAppointmentsRoutes');
const testBookingRoutes = require('./src/routes/testBookingRoutes');
console.log('⏳ loading adminTestBookingRoutes');
const adminTestBookingRoutes = require('./src/routes/adminTestBookingRoutes');
console.log('✅ adminTestBookingRoutes loaded');
const adminAppointsRoutes = require('./src/routes/AdminAppointments.routes.js');




// Register routes

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Create upload directories
const uploadDirs = [
  'uploads',
  'uploads/doctors',
  'uploads/doctors/licenses',
  'uploads/doctors/degrees',
  'uploads/doctors/ids',
  'uploads/blog-covers',
];

uploadDirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// app.use(
  //   cors({
    //     origin: ["https://neuroverse.co.in", "http://neuroverse.co.in"],
    //     methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    //     allowedHeaders: ["Content-Type", "Authorization"],
    //     credentials: true
    //   })
    // );
    
    // Routes
    app.use('/api/nueroverse/users', userRoutes);     // User: register, login
    app.use('/api/nueroverse/admin', adminRoutes);    // Admin: login, manage
    app.use('/api/nueroverse/admin/tests', adminTestRoutes);
    app.use('/api/nueroverse/hospital', hospitalRoute);
    app.use('/api/nueroverse/users/tests', userTests);
    app.use('/api/nueroverse/users/doctors', userDoctorsLists);
    app.use('/api/nueroverse/admin', adminOverviewRoutes);
    app.use('/api/nueroverse/blog', blogRoutes);
    app.use('/api/nueroverse/users/hospitals', userHospitalRoutes);
    app.use('/api/nueroverse/hospital/test-management', hospitalTestRoutes);
    app.use('/api/nueroverse/hospital/doctor-management', hospitalDoctorRoutes);
    app.use('/api/nueroverse/users/appointments', userAppointmentsRouter);
    app.use('/api/nueroverse/doctors/appointments', doctorAppointmentsRoutes);
    app.use('/api/nueroverse/doctors', doctorRoutes); // Doctor: register, login
    app.use('/api/nueroverse/users/lab/tests', testBookingRoutes);
    app.use('/api/nueroverse/admin/lab/bookings', adminTestBookingRoutes);
    app.use('/api/nueroverse/admin/appointments/bookings', adminAppointsRoutes);
    

// Health check
app.get('/api/nueroverse/health', (req, res) => {
  res.json({
    success: true,
    message: 'Neuroverse Lab API is running',
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
  
});




// Create HTTP server from Express app
const server = http.createServer(app);

// Attach Socket.IO to server
const io = new Server(server, {
  cors: {
    origin: '*', // adjust this for production (your frontend URL)
    methods: ['GET', 'POST'],
  }
});

// Socket.IO connection logic (we'll expand this later)
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Placeholder for message handlers

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});


// Start the HTTP server instead of app.listen
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Neuroverse Lab Server running on port ${PORT}`);
});
