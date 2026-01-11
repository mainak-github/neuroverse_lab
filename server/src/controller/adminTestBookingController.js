const db = require('../../config/database.config');
const nodemailer = require('nodemailer');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ==================== MULTER CONFIGURATION ====================

// Create uploads directory if it doesn't exist
const uploadDir = path.join(__dirname, '../../uploads/reports');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const bookingId = req.params.bookingId;
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const nameWithoutExt = path.basename(file.originalname, ext);
    const sanitizedName = nameWithoutExt.replace(/[^a-zA-Z0-9]/g, '_');
    cb(null, `booking_${bookingId}_${timestamp}_${sanitizedName}${ext}`);
  }
});

// File filter - only allow PDF files
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['application/pdf'];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed'), false);
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max file size
  }
});

// Export multer middleware for use in routes
exports.uploadReportFile = upload.single('report_file');

// ==================== EMAIL CONFIGURATION ====================

const emailTransporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: process.env.EMAIL_PORT || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ==================== EMAIL TEMPLATES ====================

const getStatusUpdateEmail = (booking, newStatus) => {
  const statusConfig = {
    pending: { 
      title: '⏳ Booking Received', 
      message: 'Your test booking is under review. We will confirm shortly.',
      color: '#f59e0b',
      icon: '⏳'
    },
    confirmed: { 
      title: '✅ Booking Confirmed', 
      message: 'Great news! Your test booking has been confirmed.',
      color: '#22c55e',
      icon: '✅'
    },
    sample_collected: { 
      title: '🩸 Sample Collected', 
      message: 'Your sample has been collected and sent to our laboratory for analysis.',
      color: '#0ea5e9',
      icon: '🩸'
    },
    in_progress: { 
      title: '⚗️ Test In Progress', 
      message: 'Your sample is currently being analyzed by our expert technicians.',
      color: '#8b5cf6',
      icon: '⚗️'
    },
    completed: { 
      title: '🎉 Report Ready!', 
      message: 'Your test report is ready and available for download.',
      color: '#0f766e',
      icon: '🎉'
    },
    cancelled: { 
      title: '❌ Booking Cancelled', 
      message: 'Your booking has been cancelled. Contact us if you have questions.',
      color: '#dc2626',
      icon: '❌'
    }
  };

  const config = statusConfig[newStatus] || statusConfig.pending;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #f8fafc; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, ${config.color} 0%, ${config.color}dd 100%); color: white; padding: 40px 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 28px; font-weight: 700; }
    .header p { margin: 10px 0 0; font-size: 16px; opacity: 0.95; }
    .icon { font-size: 60px; margin-bottom: 15px; }
    .content { padding: 40px 30px; }
    .status-card { background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%); border-left: 4px solid ${config.color}; padding: 25px; margin: 25px 0; border-radius: 12px; }
    .info-row { display: flex; justify-content: space-between; padding: 14px 0; border-bottom: 1px solid #e2e8f0; }
    .info-row:last-child { border-bottom: none; }
    .info-label { font-weight: 600; color: #64748b; font-size: 14px; }
    .info-value { color: #0f172a; font-weight: 500; font-size: 14px; }
    .cta-button { display: inline-block; background: ${config.color}; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
    .footer { background: #f8fafc; padding: 25px; text-align: center; color: #64748b; font-size: 13px; border-top: 1px solid #e2e8f0; }
    .notes-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; border-radius: 8px; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="icon">${config.icon}</div>
      <h1>${config.title}</h1>
      <p>Booking #${booking.booking_number}</p>
    </div>
    
    <div class="content">
      <p style="font-size: 16px; line-height: 1.6;">Dear <strong>${booking.patient_name}</strong>,</p>
      <p style="font-size: 15px; line-height: 1.7; color: #475569;">${config.message}</p>

      <div class="status-card">
        <h3 style="margin-top: 0; color: ${config.color}; font-size: 18px;">📋 Booking Information</h3>
        <div class="info-row">
          <span class="info-label">Test Name</span>
          <span class="info-value"><strong>${booking.test_name}</strong></span>
        </div>
        <div class="info-row">
          <span class="info-label">Booking Number</span>
          <span class="info-value">${booking.booking_number}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Current Status</span>
          <span class="info-value" style="color: ${config.color}; font-weight: 700;">${newStatus.toUpperCase()}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Scheduled Date</span>
          <span class="info-value">${new Date(booking.booking_date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Location</span>
          <span class="info-value">${booking.location_name}, ${booking.city}</span>
        </div>
      </div>

      ${booking.admin_notes ? `
      <div class="notes-box">
        <strong style="color: #92400e; font-size: 15px;">📝 Important Note:</strong>
        <p style="margin: 10px 0 0; color: #78350f; line-height: 1.6;">${booking.admin_notes}</p>
      </div>
      ` : ''}

      ${booking.estimated_completion_date ? `
      <p style="background: #ecfdf5; padding: 15px; border-radius: 8px; border-left: 4px solid #10b981;">
        <strong>🕐 Estimated Report Date:</strong> ${new Date(booking.estimated_completion_date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
      </p>
      ` : ''}

      ${newStatus === 'completed' && booking.report_url ? `
      <div style="text-align: center; margin: 30px 0;">
        <a href="${booking.report_url}" class="cta-button">📄 Download Your Report</a>
      </div>
      ` : ''}

      <p style="color: #64748b; font-size: 14px; margin-top: 35px; padding-top: 25px; border-top: 1px solid #e2e8f0;">
        <strong>Need Assistance?</strong><br>
        📞 Call: +91 7362909907<br>
        📧 Email: support@neuroverse.com<br>
        🌐 Visit: www.neuroverse.com
      </p>
    </div>

    <div class="footer">
      <p style="margin: 0 0 8px;"><strong>Neuroverse Lab LLP</strong></p>
      <p style="margin: 0; font-size: 12px;">Your Health, Our Priority | NABL Accredited Laboratory</p>
      <p style="margin: 8px 0 0; font-size: 11px; color: #94a3b8;">© 2025 Neuroverse Lab. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `;
};

const sendEmail = async (to, subject, html) => {
  try {
    if (!to || !process.env.EMAIL_USER) {
      console.log('⚠️ Email not configured');
      return;
    }

    const info = await emailTransporter.sendMail({
      from: `"Neuroverse Lab" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });

    console.log('✅ Email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('❌ Email error:', error.message);
  }
};

// ==================== ADMIN ENDPOINTS ====================

// 1. Admin Dashboard Stats
exports.getAdminDashboardStats = async (req, res) => {
  try {
    const [stats] = await db.query(`
      SELECT 
        COUNT(*) as total_bookings,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
        SUM(CASE WHEN status = 'sample_collected' THEN 1 ELSE 0 END) as sample_collected,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
        SUM(CASE WHEN DATE(booking_date) = CURDATE() THEN 1 ELSE 0 END) as today_bookings,
        SUM(CASE WHEN DATE(booking_date) > CURDATE() THEN 1 ELSE 0 END) as upcoming_bookings,
        SUM(total_amount) as total_revenue,
        COUNT(DISTINCT user_id) as total_patients
      FROM test_bookings
    `);

    res.json({ 
      success: true, 
      data: stats[0] 
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch dashboard statistics' 
    });
  }
};

// 2. Get Today's Bookings (Admin)
exports.getAdminTodaysBookings = async (req, res) => {
  try {
    const [bookings] = await db.query(`
      SELECT 
        tb.*,
        dt.test_name,
        dt.test_code,
        dt.sample_type,
        ll.name as location_name,
        ll.city,
        ll.phone as location_phone,
        CONCAT_WS(' ', u.first_name, u.last_name) AS user_name,
        u.email as user_email
      FROM test_bookings tb
      LEFT JOIN diagnostic_tests dt ON tb.test_id = dt.id
      LEFT JOIN lab_locations ll ON tb.location_id = ll.id
      LEFT JOIN users u ON tb.user_id = u.id
      WHERE DATE(tb.booking_date) = CURDATE()
      ORDER BY tb.booking_time ASC, tb.created_at DESC
    `);

    res.json({ 
      success: true, 
      count: bookings.length, 
      data: bookings 
    });
  } catch (error) {
    console.error('Today bookings error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch today\'s bookings' 
    });
  }
};

// 3. Get Upcoming Bookings (Admin)
exports.getAdminUpcomingBookings = async (req, res) => {
  try {
    const [bookings] = await db.query(`
      SELECT 
        tb.*,
        dt.test_name,
        dt.test_code,
        dt.sample_type,
        ll.name as location_name,
        ll.city,
        CONCAT_WS(' ', u.first_name, u.last_name) AS user_name,
        u.email as user_email
      FROM test_bookings tb
      LEFT JOIN diagnostic_tests dt ON tb.test_id = dt.id
      LEFT JOIN lab_locations ll ON tb.location_id = ll.id
      LEFT JOIN users u ON tb.user_id = u.id
      WHERE DATE(tb.booking_date) > CURDATE()
        AND tb.status IN ('pending', 'confirmed', 'sample_collected', 'in_progress')
      ORDER BY tb.booking_date ASC, tb.booking_time ASC
    `);

    res.json({ 
      success: true, 
      count: bookings.length, 
      data: bookings 
    });
  } catch (error) {
    console.error('Upcoming bookings error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch upcoming bookings' 
    });
  }
};

// 4. Get Completed Bookings (Admin)
exports.getAdminCompletedBookings = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const [bookings] = await db.query(`
      SELECT 
        tb.*,
        dt.test_name,
        dt.test_code,
        ll.name as location_name,
        ll.city,
        CONCAT_WS(' ', u.first_name, u.last_name) AS user_name,
        u.email as user_email
      FROM test_bookings tb
      LEFT JOIN diagnostic_tests dt ON tb.test_id = dt.id
      LEFT JOIN lab_locations ll ON tb.location_id = ll.id
      LEFT JOIN users u ON tb.user_id = u.id
      WHERE tb.status = 'completed'
      ORDER BY tb.test_completed_at DESC, tb.updated_at DESC
      LIMIT ? OFFSET ?
    `, [parseInt(limit), parseInt(offset)]);

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) as total FROM test_bookings WHERE status = 'completed'`
    );

    res.json({ 
      success: true, 
      count: bookings.length,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
      data: bookings 
    });
  } catch (error) {
    console.error('Completed bookings error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch completed bookings' 
    });
  }
};

// 5. Update Booking Progress/Status
exports.updateBookingProgress = async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    const { bookingId } = req.params;
    const adminId = req.user?.id || null;
    const { 
      status, 
      admin_notes, 
      technician_notes, 
      estimated_completion_date,
      report_upload_progress 
    } = req.body;

    const validStatuses = ['pending', 'confirmed', 'sample_collected', 'in_progress', 'completed', 'cancelled'];
    
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid status' 
      });
    }

    await connection.beginTransaction();

    // Get current booking
    const [bookings] = await connection.query(
      'SELECT * FROM test_bookings WHERE id = ?', 
      [bookingId]
    );

    if (bookings.length === 0) {
      await connection.rollback();
      return res.status(404).json({ 
        success: false, 
        message: 'Booking not found' 
      });
    }

    const oldBooking = bookings[0];
    const oldStatus = oldBooking.status;

    // Build update query dynamically
    let updateFields = ['updated_at = NOW()'];
    let updateValues = [];

    if (status) {
      updateFields.push('status = ?');
      updateValues.push(status);

      // Set timestamps based on status
      if (status === 'sample_collected' && !oldBooking.sample_collection_date) {
        updateFields.push('sample_collection_date = NOW()');
      }
      if (status === 'in_progress' && !oldBooking.test_started_at) {
        updateFields.push('test_started_at = NOW()');
      }
      if (status === 'completed' && !oldBooking.test_completed_at) {
        updateFields.push('test_completed_at = NOW()');
      }
    }

    if (admin_notes !== undefined) {
      updateFields.push('admin_notes = ?');
      updateValues.push(admin_notes);
    }

    if (technician_notes !== undefined) {
      updateFields.push('technician_notes = ?');
      updateValues.push(technician_notes);
    }

    if (estimated_completion_date) {
      updateFields.push('estimated_completion_date = ?');
      updateValues.push(estimated_completion_date);
    }

    if (report_upload_progress !== undefined) {
      updateFields.push('report_upload_progress = ?');
      updateValues.push(report_upload_progress);
    }

    updateValues.push(bookingId);

    // Update booking
    await connection.query(
      `UPDATE test_bookings SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    );

    // ✅ SAFER ACTIVITY LOGGING
    try {
      if (adminId) {
        const [adminExists] = await connection.query(
          'SELECT id FROM admins WHERE id = ? LIMIT 1',
          [adminId]
        );

        if (adminExists.length > 0) {
          await connection.query(`
            INSERT INTO admin_booking_activities 
            (booking_id, admin_id, action, old_value, new_value, notes, created_at)
            VALUES (?, ?, ?, ?, ?, ?, NOW())
          `, [
            bookingId,
            adminId,
            status ? 'status_update' : 'info_update',
            oldStatus,
            status || 'info_updated',
            admin_notes || technician_notes || null
          ]);
        }
      }
    } catch (activityError) {
      console.error('⚠️ Activity logging failed (non-critical):', activityError.message);
    }

    await connection.commit();

    // Fetch updated booking with relations
    const [updated] = await connection.query(`
      SELECT tb.*, 
        dt.test_name, dt.test_code, dt.preparation_instructions,
        ll.name as location_name, ll.city
      FROM test_bookings tb
      LEFT JOIN diagnostic_tests dt ON tb.test_id = dt.id
      LEFT JOIN lab_locations ll ON tb.location_id = ll.id
      WHERE tb.id = ?
    `, [bookingId]);

    const updatedBooking = updated[0];

    console.log(`✅ Booking ${bookingId} updated: ${oldStatus} → ${status || 'info updated'}`);

    // Send email notification if status changed
    if (status && status !== oldStatus) {
      setImmediate(async () => {
        try {
          if (updatedBooking.patient_email) {
            await sendEmail(
              updatedBooking.patient_email,
              `📋 Booking Status Update - ${updatedBooking.booking_number}`,
              getStatusUpdateEmail(updatedBooking, status)
            );
          }
        } catch (error) {
          console.error('⚠️ Notification error:', error.message);
        }
      });
    }

    res.json({ 
      success: true, 
      message: 'Booking updated successfully', 
      data: updatedBooking 
    });

  } catch (error) {
    await connection.rollback();
    console.error('Update booking error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update booking' 
    });
  } finally {
    connection.release();
  }
};

// 6. Upload Test Report (WITH MULTER FILE UPLOAD)
exports.uploadTestReport = async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    console.log('🔥 uploadTestReport HIT');
    console.log('BODY:', req.body);
    console.log('FILE:', req.file);
    const { bookingId } = req.params;
    const adminId = req.user?.id || null;
    const admin_notes = req.body?.admin_notes || null;


    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'Report file is required' 
      });
    }

    const reportFile = req.file;
    const reportUrl = `/uploads/reports/${reportFile.filename}`; // Relative URL
    const reportFileName = reportFile.originalname;
    const reportFileSize = reportFile.size;

    await connection.beginTransaction();

    // Update booking with report
    await connection.query(`
      UPDATE test_bookings 
      SET 
        report_url = ?,
        report_file_name = ?,
        report_file_size = ?,
        report_uploaded_at = NOW(),
        report_uploaded_by = ?,
        report_upload_progress = 100,
        status = 'completed',
        test_completed_at = COALESCE(test_completed_at, NOW()),
        admin_notes = COALESCE(?, admin_notes),
        updated_at = NOW()
      WHERE id = ?
    `, [
      reportUrl,
      reportFileName,
      reportFileSize,
      adminId,
      admin_notes,
      bookingId
    ]);

    // ✅ SAFER ACTIVITY LOGGING
    try {
      if (adminId) {
        const [adminExists] = await connection.query(
          'SELECT id FROM admins WHERE id = ? LIMIT 1',
          [adminId]
        );

        if (adminExists.length > 0) {
          await connection.query(`
            INSERT INTO admin_booking_activities 
            (booking_id, admin_id, action, new_value, notes, created_at)
            VALUES (?, ?, 'report_upload', ?, ?, NOW())
          `, [bookingId, adminId, reportUrl, admin_notes || `Report uploaded: ${reportFileName}`]);
        }
      }
    } catch (activityError) {
      console.error('⚠️ Activity logging failed (non-critical):', activityError.message);
      
    }

    await connection.commit();

    // Fetch updated booking
    const [bookings] = await connection.query(`
      SELECT tb.*, 
        dt.test_name, dt.test_code,
        ll.name as location_name, ll.city
      FROM test_bookings tb
      LEFT JOIN diagnostic_tests dt ON tb.test_id = dt.id
      LEFT JOIN lab_locations ll ON tb.location_id = ll.id
      WHERE tb.id = ?
    `, [bookingId]);

    const booking = bookings[0];

    console.log(`✅ Report uploaded for booking ${bookingId}: ${reportFileName}`);

    // Send notification
    setImmediate(async () => {
      try {
        if (booking.patient_email) {
          // Create full URL for email
          const fullReportUrl = `${process.env.APP_URL || 'http://localhost:3000'}${reportUrl}`;
          booking.report_url = fullReportUrl;
          
          await sendEmail(
            booking.patient_email,
            `🎉 Your Test Report is Ready - ${booking.booking_number}`,
            getStatusUpdateEmail(booking, 'completed')
          );
        }
      } catch (error) {
        console.error('⚠️ Report notification error:', error.message);
      }
    });

    res.json({ 
      success: true, 
      message: 'Report uploaded successfully', 
      data: booking 
    });

  } catch (error) {
    await connection.rollback();
    
    // Delete uploaded file if transaction fails
    if (req.file) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('⚠️ Failed to delete file:', unlinkError.message);
      }
    }
    
    console.error('Upload report error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to upload report: ' + error.message 
    });
  } finally {
    connection.release();
  }
};

// 7. Delete Booking (Admin)
exports.deleteBooking = async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    const { bookingId } = req.params;
    const adminId = req.user?.id || null;

    await connection.beginTransaction();

    // Check if booking exists
    const [bookings] = await connection.query(
      'SELECT * FROM test_bookings WHERE id = ?',
      [bookingId]
    );

    if (bookings.length === 0) {
      await connection.rollback();
      return res.status(404).json({ 
        success: false, 
        message: 'Booking not found' 
      });
    }

    // ✅ SAFER ACTIVITY LOGGING
    try {
      if (adminId) {
        const [adminExists] = await connection.query(
          'SELECT id FROM admins WHERE id = ? LIMIT 1',
          [adminId]
        );

        if (adminExists.length > 0) {
          await connection.query(`
            INSERT INTO admin_booking_activities 
            (booking_id, admin_id, action, old_value, notes, created_at)
            VALUES (?, ?, 'deleted', ?, 'Booking deleted by admin', NOW())
          `, [bookingId, adminId, JSON.stringify(bookings[0])]);
        }
      }
    } catch (activityError) {
      console.error('⚠️ Activity logging failed (non-critical):', activityError.message);
    }

    // Delete booking
    await connection.query('DELETE FROM test_bookings WHERE id = ?', [bookingId]);

    await connection.commit();

    console.log(`✅ Booking ${bookingId} deleted by admin ${adminId}`);

    res.json({ 
      success: true, 
      message: 'Booking deleted successfully' 
    });

  } catch (error) {
    await connection.rollback();
    console.error('Delete booking error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete booking' 
    });
  } finally {
    connection.release();
  }
};

// 8. Get Booking Activity Log
exports.getBookingActivityLog = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const [activities] = await db.query(`
      SELECT 
        aba.*,
        a.name as admin_name,
        a.email as admin_email
      FROM admin_booking_activities aba
      LEFT JOIN admins a ON aba.admin_id = a.id
      WHERE aba.booking_id = ?
      ORDER BY aba.created_at DESC
    `, [bookingId]);

    res.json({ 
      success: true, 
      count: activities.length, 
      data: activities 
    });

  } catch (error) {
    console.error('Activity log error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch activity log' 
    });
  }
};

module.exports = exports;
