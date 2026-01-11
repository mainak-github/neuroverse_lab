const express = require('express');
const router = express.Router();
const db = require('../../config/database.config');
const { protect,doctorAuth } = require('../middleware/auth.middleware');
const nodemailer = require('nodemailer');

// ============================================
// EMAIL CONFIGURATION
// ============================================
const createEmailTransporter = () => {
  try {
    const transporter = nodemailer.createTransport({
      host: 'neuroverse.co.in',
      port: 587,
      secure: false,
      auth: {
        user: 'no-reply@neuroverse.co.in',
        pass: 'neuroverse@#321',
      },
      tls: {
        rejectUnauthorized: false,
      },
    });

    return transporter;
  } catch (error) {
    console.error('❌ Failed to create email transporter:', error);
    return null;
  }
};

const emailTransporter = createEmailTransporter();

// ============================================
// SEND APPROVAL EMAIL TO PATIENT
// ============================================
async function sendApprovalEmail(appointment, patientEmail) {
  if (!emailTransporter || !patientEmail) return false;

  const mailOptions = {
    from: '"Neuroverse Healthcare" <no-reply@neuroverse.co.in>',
    to: patientEmail,
    subject: `✅ Appointment Confirmed - ${appointment.appointment_number}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; background: #fff; }
    .header { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); color: white; padding: 30px; text-align: center; }
    .content { padding: 30px; }
    .details { background: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #11998e; }
    .footer { background: #f0f0f0; padding: 20px; text-align: center; font-size: 12px; color: #666; }
    .status-badge { background: #28a745; color: white; padding: 8px 16px; border-radius: 20px; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">✅ Appointment Confirmed!</h1>
    </div>
    <div class="content">
      <h2>Hello ${appointment.patient_name}!</h2>
      <p>Great news! Your appointment with <strong>Dr. ${appointment.doctor_name}</strong> has been confirmed.</p>
      <div class="details">
        <p><strong>📋 Appointment Number:</strong> ${appointment.appointment_number}</p>
        <p><strong>👨‍⚕️ Doctor:</strong> Dr. ${appointment.doctor_name}</p>
        <p><strong>📅 Date:</strong> ${new Date(appointment.appointment_date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        <p><strong>🕐 Time:</strong> ${appointment.appointment_time}</p>
        <p><strong>💰 Consultation Fee:</strong> ₹${appointment.consultation_fee}</p>
        <p><strong>Status:</strong> <span class="status-badge">CONFIRMED</span></p>
      </div>
      <p><strong>Please arrive 15 minutes early with your ID proof.</strong></p>
      <p>Need to reschedule? Contact us at +91 98713 03453</p>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} Neuroverse Healthcare. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
    `,
  };

  try {
    await emailTransporter.sendMail(mailOptions);
    console.log(`✅ Approval email sent to: ${patientEmail}`);
    return true;
  } catch (error) {
    console.error('❌ Approval email error:', error.message);
    return false;
  }
}

// ============================================
// SEND REJECTION EMAIL TO PATIENT
// ============================================
async function sendRejectionEmail(appointment, patientEmail, reason) {
  if (!emailTransporter || !patientEmail) return false;

  const mailOptions = {
    from: '"Neuroverse Healthcare" <no-reply@neuroverse.co.in>',
    to: patientEmail,
    subject: `Appointment Update - ${appointment.appointment_number}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; background: #fff; }
    .header { background: linear-gradient(135deg, #eb3349 0%, #f45c43 100%); color: white; padding: 30px; text-align: center; }
    .content { padding: 30px; }
    .details { background: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #dc3545; }
    .footer { background: #f0f0f0; padding: 20px; text-align: center; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">Appointment Update</h1>
    </div>
    <div class="content">
      <h2>Hello ${appointment.patient_name},</h2>
      <p>We regret to inform you that your appointment request has been declined.</p>
      <div class="details">
        <p><strong>📋 Appointment Number:</strong> ${appointment.appointment_number}</p>
        <p><strong>👨‍⚕️ Doctor:</strong> Dr. ${appointment.doctor_name}</p>
        <p><strong>📅 Requested Date:</strong> ${new Date(appointment.appointment_date).toLocaleDateString('en-IN')}</p>
        <p><strong>Reason:</strong> ${reason || 'Doctor unavailable at requested time'}</p>
      </div>
      <p>Please book another appointment or contact us at +91 98713 03453 for assistance.</p>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} Neuroverse Healthcare. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
    `,
  };

  try {
    await emailTransporter.sendMail(mailOptions);
    console.log(`✅ Rejection email sent to: ${patientEmail}`);
    return true;
  } catch (error) {
    console.error('❌ Rejection email error:', error.message);
    return false;
  }
}

// ============================================
// ROUTES
// ============================================

// 1. GET Doctor Dashboard Statistics
router.get('/dashboard/stats',protect, doctorAuth, async (req, res) => {
  try {
    const doctorId = req.user.id;

    const [stats] = await db.query(
      `SELECT 
        COUNT(*) as total_appointments,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
        COUNT(DISTINCT user_id) as total_patients,
        COALESCE(SUM(consultation_fee), 0) as total_revenue
       FROM appointments 
       WHERE doctor_id = ?`,
      [doctorId]
    );

    const [today] = await db.query(
      `SELECT COUNT(*) as count 
       FROM appointments 
       WHERE doctor_id = ? 
       AND appointment_date = CURDATE()
       AND status IN ('pending', 'confirmed')`,
      [doctorId]
    );

    const [upcoming] = await db.query(
      `SELECT COUNT(*) as count 
       FROM appointments 
       WHERE doctor_id = ? 
       AND appointment_date >= CURDATE()
       AND status IN ('pending', 'confirmed')`,
      [doctorId]
    );

    res.json({
      success: true,
      data: {
        total_appointments: stats[0].total_appointments || 0,
        pending: stats[0].pending || 0,
        confirmed: stats[0].confirmed || 0,
        completed: stats[0].completed || 0,
        cancelled: stats[0].cancelled || 0,
        total_patients: stats[0].total_patients || 0,
        total_revenue: stats[0].total_revenue || 0,
        today_appointments: today[0].count || 0,
        upcoming_appointments: upcoming[0].count || 0
      }
    });

  } catch (error) {
    console.error('❌ Error fetching doctor dashboard stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard statistics'
    });
  }
});

// 2. GET All Doctor Appointments (with filters)
router.get('/my-appointments', protect, doctorAuth, async (req, res) => {
  try {
    const doctorId = req.user.id;
    const { status, date, limit } = req.query;

    let query = `
      SELECT a.*, 
             CONCAT(u.first_name, ' ', u.last_name) as user_name,
             u.email as user_email,
             u.phone as user_phone
      FROM appointments a
      LEFT JOIN users u ON a.user_id = u.id
      WHERE a.doctor_id = ?
    `;

    const params = [doctorId];

    if (status) {
      query += ' AND a.status = ?';
      params.push(status);
    }

    if (date) {
      query += ' AND a.appointment_date = ?';
      params.push(date);
    }

    query += ' ORDER BY a.appointment_date DESC, a.appointment_time DESC';

    if (limit) {
      query += ' LIMIT ?';
      params.push(parseInt(limit));
    }

    const [appointments] = await db.query(query, params);

    res.json({
      success: true,
      count: appointments.length,
      data: appointments
    });

  } catch (error) {
    console.error('❌ Error fetching doctor appointments:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching appointments'
    });
  }
});
// 3. GET Today's Appointments
router.get('/today', protect, doctorAuth, async (req, res) => {
  try {
    const doctorId = req.user.id;

    const [appointments] = await db.query(
      `SELECT a.*, 
              CONCAT(u.first_name, ' ', u.last_name) as user_name,
              u.email as user_email,
              u.phone as user_phone
       FROM appointments a
       LEFT JOIN users u ON a.user_id = u.id
       WHERE a.doctor_id = ? 
       AND a.appointment_date = CURDATE()
       AND a.status IN ('pending', 'confirmed')
       ORDER BY a.appointment_time ASC`,
      [doctorId]
    );

    res.json({
      success: true,
      count: appointments.length,
      data: appointments
    });

  } catch (error) {
    console.error('❌ Error fetching today appointments:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching today\'s appointments'
    });
  }
});


// 4. GET Upcoming Appointments
router.get('/upcoming', protect, doctorAuth, async (req, res) => {
  try {
    const doctorId = req.user.id;
    const { limit = 10 } = req.query;

    const [appointments] = await db.query(
      `SELECT a.*, 
              CONCAT(u.first_name, ' ', u.last_name) as user_name,
              u.email as user_email,
              u.phone as user_phone
       FROM appointments a
       LEFT JOIN users u ON a.user_id = u.id
       WHERE a.doctor_id = ? 
       AND a.appointment_date >= CURDATE()
       AND a.status IN ('pending', 'confirmed')
       ORDER BY a.appointment_date ASC, a.appointment_time ASC
       LIMIT ?`,
      [doctorId, parseInt(limit)]
    );

    res.json({
      success: true,
      count: appointments.length,
      data: appointments
    });

  } catch (error) {
    console.error('❌ Error fetching upcoming appointments:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching upcoming appointments'
    });
  }
});


// 5. GET Pending Appointments (for approval)
router.get('/pending', protect, doctorAuth, async (req, res) => {
  try {
    const doctorId = req.user.id;

    const [appointments] = await db.query(
      `SELECT a.*, 
              CONCAT(u.first_name, ' ', u.last_name) as user_name,
              u.email as user_email,
              u.phone as user_phone
       FROM appointments a
       LEFT JOIN users u ON a.user_id = u.id
       WHERE a.doctor_id = ? 
       AND a.status = 'pending'
       ORDER BY a.created_at DESC`,
      [doctorId]
    );

    res.json({
      success: true,
      count: appointments.length,
      data: appointments
    });

  } catch (error) {
    console.error('❌ Error fetching pending appointments:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching pending appointments'
    });
  }
});


// 6. PUT Approve Appointment
router.put('/:id/approve', protect,doctorAuth, async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    const appointmentId = req.params.id;
    const doctorId = req.user.id;

    await connection.beginTransaction();

    // Get appointment details
    const [appointments] = await connection.query(
      `SELECT a.*, 
              CONCAT(d.first_name, ' ', d.last_name) as doctor_name
       FROM appointments a
       LEFT JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = ? AND a.doctor_id = ?`,
      [appointmentId, doctorId]
    );

    if (appointments.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Appointment not found or unauthorized'
      });
    }

    const appointment = appointments[0];

    if (appointment.status !== 'pending') {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Only pending appointments can be approved'
      });
    }

    // Update appointment status
    await connection.query(
      `UPDATE appointments 
       SET status = 'confirmed', 
           confirmed_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [appointmentId]
    );

    await connection.commit();

    // Send approval email (async)
    setImmediate(async () => {
      if (appointment.patient_email) {
        await sendApprovalEmail(appointment, appointment.patient_email);
      }
    });

    res.json({
      success: true,
      message: 'Appointment approved successfully',
      data: { id: appointmentId, status: 'confirmed' }
    });

  } catch (error) {
    await connection.rollback();
    console.error('❌ Error approving appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Error approving appointment'
    });
  } finally {
    connection.release();
  }
});

// 7. PUT Reject Appointment
router.put('/:id/reject', protect,doctorAuth, async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    const appointmentId = req.params.id;
    const doctorId = req.user.id;
    const { reason } = req.body;

    await connection.beginTransaction();

    const [appointments] = await connection.query(
      `SELECT a.*, 
              CONCAT(d.first_name, ' ', d.last_name) as doctor_name
       FROM appointments a
       LEFT JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = ? AND a.doctor_id = ?`,
      [appointmentId, doctorId]
    );

    if (appointments.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Appointment not found or unauthorized'
      });
    }

    const appointment = appointments[0];

    await connection.query(
      `UPDATE appointments 
       SET status = 'cancelled', 
           notes = CONCAT(COALESCE(notes, ''), '\nRejection Reason: ', ?),
           updated_at = NOW()
       WHERE id = ?`,
      [reason || 'Doctor unavailable', appointmentId]
    );

    await connection.commit();

    // Send rejection email (async)
    setImmediate(async () => {
      if (appointment.patient_email) {
        await sendRejectionEmail(appointment, appointment.patient_email, reason);
      }
    });

    res.json({
      success: true,
      message: 'Appointment rejected',
      data: { id: appointmentId, status: 'cancelled' }
    });

  } catch (error) {
    await connection.rollback();
    console.error('❌ Error rejecting appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Error rejecting appointment'
    });
  } finally {
    connection.release();
  }
});

// 8. PUT Complete Appointment
router.put('/:id/complete', protect,doctorAuth, async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    const appointmentId = req.params.id;
    const doctorId = req.user.id;
    const { diagnosis, prescription, notes } = req.body;

    await connection.beginTransaction();

    const [appointments] = await connection.query(
      `SELECT * FROM appointments WHERE id = ? AND doctor_id = ?`,
      [appointmentId, doctorId]
    );

    if (appointments.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    await connection.query(
      `UPDATE appointments 
       SET status = 'completed',
           notes = ?,
           updated_at = NOW(),
           completed_at = NOW()
       WHERE id = ?`,
      [notes || '', appointmentId]
    );

    await connection.commit();

    res.json({
      success: true,
      message: 'Appointment marked as completed',
      data: { id: appointmentId, status: 'completed' }
    });

  } catch (error) {
    await connection.rollback();
    console.error('❌ Error completing appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Error completing appointment'
    });
  } finally {
    connection.release();
  }
});

// 9. GET Single Appointment Details
router.get('/:id', protect, doctorAuth, async (req, res) => {
  try {
    const appointmentId = req.params.id;
    const doctorId = req.user.id;

    const [appointments] = await db.query(
      `SELECT a.*, 
              CONCAT(u.first_name, ' ', u.last_name) as user_name,
              u.email as user_email,
              u.phone as user_phone,
              u.address as user_address
       FROM appointments a
       LEFT JOIN users u ON a.user_id = u.id
       WHERE a.id = ? AND a.doctor_id = ?`,
      [appointmentId, doctorId]
    );

    if (appointments.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    res.json({
      success: true,
      data: appointments[0]
    });

  } catch (error) {
    console.error('❌ Error fetching appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching appointment details'
    });
  }
});

module.exports = router;
