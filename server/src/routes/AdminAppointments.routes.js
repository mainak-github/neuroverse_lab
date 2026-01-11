const express = require('express');
const router = express.Router();
const db = require('../../config/database.config');
const { protect,adminAuth } = require('../middleware/auth.middleware');
const nodemailer = require('nodemailer');

// ============================================
// 🛡️ ADMIN MIDDLEWARE
// ============================================
// Ensure the user is actually an admin
// const adminAuth = (req, res, next) => {
//   if (req.user && (req.user.role === 'admin' || req.user.isAdmin === true)) {
//     next();
//   } else {
//     res.status(403).json({ success: false, message: 'Access denied: Admins only' });
//   }
// };

// ============================================
// 📧 EMAIL CONFIGURATION (Shared Logic)
// ============================================
const transporter = nodemailer.createTransport({
  host: 'neuroverse.co.in',
  port: 587,
  secure: false,
  auth: {
    user: 'no-reply@neuroverse.co.in',
    pass: 'neuroverse@#321',
  },
  tls: { rejectUnauthorized: false },
});

// Helper: Send Approval Email
async function sendAdminApprovalEmail(appointment) {
  const mailOptions = {
    from: '"Neuroverse Admin" <no-reply@neuroverse.co.in>',
    to: appointment.patient_email,
    subject: `✅ Appointment Confirmed - ${appointment.appointment_number}`,
    html: `
      <h3>Appointment Confirmed by Admin</h3>
      <p>Dear ${appointment.patient_name},</p>
      <p>Your appointment with <strong>Dr. ${appointment.doctor_name}</strong> has been officially confirmed.</p>
      <p><strong>Date:</strong> ${new Date(appointment.appointment_date).toLocaleDateString()}</p>
      <p><strong>Time:</strong> ${appointment.appointment_time}</p>
      <p>Please arrive 15 minutes early.</p>
    `
  };
  try { await transporter.sendMail(mailOptions); } catch (e) { console.error('Email failed', e); }
}

// Helper: Send Rejection Email
async function sendAdminRejectionEmail(appointment, reason) {
  const mailOptions = {
    from: '"Neuroverse Admin" <no-reply@neuroverse.co.in>',
    to: appointment.patient_email,
    subject: `Appointment Update - ${appointment.appointment_number}`,
    html: `
      <h3>Appointment Cancelled</h3>
      <p>Dear ${appointment.patient_name},</p>
      <p>Your appointment has been cancelled by the administration.</p>
      <p><strong>Reason:</strong> ${reason}</p>
      <p>Please contact support for further details.</p>
    `
  };
  try { await transporter.sendMail(mailOptions); } catch (e) { console.error('Email failed', e); }
}



// ============================================
// 📅 SPECIALIZED ROUTES (Upcoming, Completed, Cancelled)
// ============================================

// 1. GET Upcoming Appointments (Sorted by Soonest First)
router.get('/upcoming', protect, adminAuth, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const query = `
      SELECT a.*, 
             CONCAT(d.first_name, ' ', d.last_name) as doctor_name,
             d.specialization,
             CONCAT(u.first_name, ' ', u.last_name) as patient_name_registered,
             u.phone as patient_phone_registered
      FROM appointments a
      LEFT JOIN doctors d ON a.doctor_id = d.id
      LEFT JOIN users u ON a.user_id = u.id
      WHERE a.appointment_date >= CURDATE() 
      AND a.status IN ('confirmed', 'pending')
      ORDER BY a.appointment_date ASC, a.appointment_time ASC
      LIMIT ? OFFSET ?
    `;

    const [appointments] = await db.query(query, [parseInt(limit), parseInt(offset)]);
    
    // Get count for pagination
    const [countResult] = await db.query(`
      SELECT COUNT(*) as count FROM appointments 
      WHERE appointment_date >= CURDATE() AND status IN ('confirmed', 'pending')
    `);

    res.json({
      success: true,
      count: appointments.length,
      total: countResult[0].count,
      data: appointments
    });
  } catch (error) {
    console.error('Admin Upcoming Error:', error);
    res.status(500).json({ success: false, message: 'Error fetching upcoming appointments' });
  }
});

// 2. GET Completed Appointments (Sorted by Most Recent First)
router.get('/completed', protect, adminAuth, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const query = `
      SELECT a.*, 
             CONCAT(d.first_name, ' ', d.last_name) as doctor_name,
             d.specialization
      FROM appointments a
      LEFT JOIN doctors d ON a.doctor_id = d.id
      WHERE a.status = 'completed'
      ORDER BY a.appointment_date DESC, a.appointment_time DESC
      LIMIT ? OFFSET ?
    `;

    const [appointments] = await db.query(query, [parseInt(limit), parseInt(offset)]);

    const [countResult] = await db.query(`SELECT COUNT(*) as count FROM appointments WHERE status = 'completed'`);

    res.json({
      success: true,
      count: appointments.length,
      total: countResult[0].count,
      data: appointments
    });
  } catch (error) {
    console.error('Admin Completed Error:', error);
    res.status(500).json({ success: false, message: 'Error fetching completed appointments' });
  }
});

// 3. GET Cancelled Appointments (Sorted by Most Recent First)
router.get('/cancelled', protect, adminAuth, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const query = `
      SELECT a.*, 
             CONCAT(d.first_name, ' ', d.last_name) as doctor_name,
             a.notes as cancellation_reason
      FROM appointments a
      LEFT JOIN doctors d ON a.doctor_id = d.id
      WHERE a.status = 'cancelled'
      ORDER BY a.updated_at DESC
      LIMIT ? OFFSET ?
    `;

    const [appointments] = await db.query(query, [parseInt(limit), parseInt(offset)]);

    const [countResult] = await db.query(`SELECT COUNT(*) as count FROM appointments WHERE status = 'cancelled'`);

    res.json({
      success: true,
      count: appointments.length,
      total: countResult[0].count,
      data: appointments
    });
  } catch (error) {
    console.error('Admin Cancelled Error:', error);
    res.status(500).json({ success: false, message: 'Error fetching cancelled appointments' });
  }
});





// ============================================
// 📜 HISTORY ROUTES
// ============================================

// 1. 🌍 GLOBAL HISTORY (Archive of all Completed & Cancelled)
// Usage: GET /api/v1/admin/appointments/history?page=1
router.get('/history', protect, adminAuth, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const query = `
      SELECT a.*, 
             CONCAT(d.first_name, ' ', d.last_name) as doctor_name,
             CONCAT(u.first_name, ' ', u.last_name) as patient_name,
             d.specialization
      FROM appointments a
      LEFT JOIN doctors d ON a.doctor_id = d.id
      LEFT JOIN users u ON a.user_id = u.id
      WHERE a.status IN ('completed', 'cancelled')
      ORDER BY a.appointment_date DESC, a.appointment_time DESC
      LIMIT ? OFFSET ?
    `;

    const [appointments] = await db.query(query, [parseInt(limit), parseInt(offset)]);
    
    // Count total for pagination
    const [countResult] = await db.query(`
      SELECT COUNT(*) as count 
      FROM appointments 
      WHERE status IN ('completed', 'cancelled')
    `);

    res.json({
      success: true,
      count: appointments.length,
      total: countResult[0].count,
      data: appointments
    });
  } catch (error) {
    console.error('Admin Global History Error:', error);
    res.status(500).json({ success: false, message: 'Error fetching history' });
  }
});

// 2. 👤 INDIVIDUAL PATIENT HISTORY (One User's timeline)
// Usage: GET /api/v1/admin/appointments/user-history/15
router.get('/user-history/:userId', protect, adminAuth, async (req, res) => {
  try {
    const { userId } = req.params;

    const query = `
      SELECT a.*, 
             CONCAT(d.first_name, ' ', d.last_name) as doctor_name,
             d.specialization
      FROM appointments a
      LEFT JOIN doctors d ON a.doctor_id = d.id
      WHERE a.user_id = ?
      ORDER BY a.appointment_date DESC
    `;

    const [history] = await db.query(query, [userId]);

    // Calculate quick stats for this user
    const stats = {
      total: history.length,
      completed: history.filter(h => h.status === 'completed').length,
      cancelled: history.filter(h => h.status === 'cancelled').length,
      no_show_rate: 0 // You can calculate this if you track 'no-show' status
    };

    res.json({
      success: true,
      stats: stats,
      data: history
    });
  } catch (error) {
    console.error('Patient History Error:', error);
    res.status(500).json({ success: false, message: 'Error fetching user history' });
  }
});



// ============================================
// 📊 1. ADMIN DASHBOARD STATS
// ============================================
router.get('/stats', protect, adminAuth, async (req, res) => {
  try {
    const [stats] = await db.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
        COALESCE(SUM(consultation_fee), 0) as total_revenue
      FROM appointments
    `);

    // Get today's breakdown
    const [todayStats] = await db.query(`
      SELECT COUNT(*) as count 
      FROM appointments 
      WHERE appointment_date = CURDATE()
    `);

    res.json({
      success: true,
      data: {
        lifetime: stats[0],
        today_volume: todayStats[0].count
      }
    });
  } catch (error) {
    console.error('Admin Stats Error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

// ============================================
// 📋 2. GET ALL APPOINTMENTS (FILTERABLE)
// ============================================
// Supports: ?page=1&limit=10&status=pending&search=john&date=2024-12-16&doctor_id=5
router.get('/all', protect, adminAuth, async (req, res) => {
  try {
    const { page = 1, limit = 20, status, search, date, doctor_id, sort } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT a.*, 
             CONCAT(d.first_name, ' ', d.last_name) as doctor_name,
             d.specialization,
             CONCAT(u.first_name, ' ', u.last_name) as registered_user_name,
             u.email as registered_email
      FROM appointments a
      LEFT JOIN doctors d ON a.doctor_id = d.id
      LEFT JOIN users u ON a.user_id = u.id
      WHERE 1=1
    `;
    
    const params = [];

    // Filters
    if (status && status !== 'all') {
      query += ` AND a.status = ?`;
      params.push(status);
    }
    if (date) {
      query += ` AND a.appointment_date = ?`;
      params.push(date);
    }
    if (doctor_id) {
      query += ` AND a.doctor_id = ?`;
      params.push(doctor_id);
    }
    if (search) {
      query += ` AND (a.patient_name LIKE ? OR a.appointment_number LIKE ? OR d.first_name LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    // Sorting
    if (sort === 'oldest') {
      query += ` ORDER BY a.appointment_date ASC, a.appointment_time ASC`;
    } else {
      query += ` ORDER BY a.appointment_date DESC, a.appointment_time DESC`;
    }

    // Pagination
    query += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const [appointments] = await db.query(query, params);

    // Get Total Count for Pagination
    // Note: In production, optimize this count query to match filters
    const [total] = await db.query(`SELECT COUNT(*) as count FROM appointments`);

    res.json({
      success: true,
      count: appointments.length,
      total: total[0].count,
      totalPages: Math.ceil(total[0].count / limit),
      currentPage: parseInt(page),
      data: appointments
    });

  } catch (error) {
    console.error('Admin Fetch Error:', error);
    res.status(500).json({ success: false, message: 'Error fetching records' });
  }
});

// ============================================
// 📅 3. QUICK SHORTCUTS (TODAY & PENDING)
// ============================================

// Get Today's Schedule (For Admin Overview)
router.get('/today', protect, adminAuth, async (req, res) => {
  try {
    const [appointments] = await db.query(`
      SELECT a.*, CONCAT(d.first_name, ' ', d.last_name) as doctor_name
      FROM appointments a
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.appointment_date = CURDATE()
      ORDER BY a.appointment_time ASC
    `);
    res.json({ success: true, count: appointments.length, data: appointments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// ⚙️ 4. STATUS MANAGEMENT (The "God Mode" Actions)
// ============================================

// ✅ Approve Appointment (Admin Override)
router.put('/:id/approve', protect, adminAuth, async (req, res) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const { id } = req.params;

    // Check existence
    const [check] = await connection.query(
      `SELECT a.*, CONCAT(d.first_name, ' ', d.last_name) as doctor_name 
       FROM appointments a JOIN doctors d ON a.doctor_id = d.id WHERE a.id = ?`, [id]
    );
    if (check.length === 0) throw new Error("Appointment not found");

    // Update
    await connection.query(
      `UPDATE appointments SET status = 'confirmed', confirmed_at = NOW() WHERE id = ?`, [id]
    );

    await connection.commit();
    
    // Send Email
    sendAdminApprovalEmail(check[0]);

    res.json({ success: true, message: 'Appointment approved by Admin' });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ success: false, message: error.message });
  } finally {
    connection.release();
  }
});

// ❌ Reject/Cancel Appointment
router.put('/:id/reject', protect, adminAuth, async (req, res) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const { id } = req.params;
    const { reason } = req.body; // Admin provides reason

    const [check] = await connection.query(`SELECT * FROM appointments WHERE id = ?`, [id]);
    if (check.length === 0) throw new Error("Appointment not found");

    await connection.query(
      `UPDATE appointments 
       SET status = 'cancelled', notes = CONCAT(COALESCE(notes,''), '\nAdmin Cancelled: ', ?) 
       WHERE id = ?`, 
      [reason || 'Administrative Action', id]
    );

    await connection.commit();
    
    // Send Email
    sendAdminRejectionEmail(check[0], reason || 'Administrative decision');

    res.json({ success: true, message: 'Appointment cancelled by Admin' });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ success: false, message: error.message });
  } finally {
    connection.release();
  }
});

// 🏁 Mark as Completed (Force Complete)
router.put('/:id/complete', protect, adminAuth, async (req, res) => {
  try {
    await db.query(
      `UPDATE appointments SET status = 'completed', completed_at = NOW() WHERE id = ?`, 
      [req.params.id]
    );
    res.json({ success: true, message: 'Marked as completed' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// 🗑️ 5. DELETE APPOINTMENT (Permanent Removal)
// ============================================
router.delete('/:id', protect, adminAuth, async (req, res) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    
    // Optional: Archive before delete?
    // For now, hard delete as requested
    const [result] = await connection.query(`DELETE FROM appointments WHERE id = ?`, [req.params.id]);

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    await connection.commit();
    res.json({ success: true, message: 'Appointment record permanently deleted' });
  } catch (error) {
    await connection.rollback();
    console.error('Delete Error:', error);
    res.status(500).json({ success: false, message: 'Error deleting record' });
  } finally {
    connection.release();
  }
});

module.exports = router;