const db = require('../../config/database.config');
const nodemailer = require('nodemailer');
const twilio = require('twilio');

// ==================== EMAIL/SMS CONFIGURATION ====================

// Email transporter
const emailTransporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: process.env.EMAIL_PORT || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Twilio client
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// ==================== EMAIL TEMPLATES ====================

const getUserBookingConfirmationEmail = (booking) => {
  const collectionType = booking.collection_type === 'home' ? 'Home Collection' : 'Lab Visit';
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 30px auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #0f766e 0%, #0ea5e9 100%); color: white; padding: 30px; text-align: center; }
    .content { padding: 30px; }
    .booking-card { background: #f8fafc; border-left: 4px solid #0f766e; padding: 20px; margin: 20px 0; border-radius: 8px; }
    .info-row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #e2e8f0; }
    .info-label { font-weight: 600; color: #475569; }
    .info-value { color: #1e293b; }
    .price-box { background: linear-gradient(135deg, #0f766e 0%, #0ea5e9 100%); color: white; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0; }
    .price-amount { font-size: 36px; font-weight: 700; margin: 10px 0; }
    .footer { background: #f8fafc; padding: 20px; text-align: center; color: #64748b; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🧪 Test Booking Confirmed!</h1>
      <p style="margin: 10px 0 0;">Your diagnostic test has been booked successfully</p>
    </div>
    
    <div class="content">
      <p>Dear <strong>${booking.patient_name}</strong>,</p>
      <p>Thank you for booking with <strong>Neuroverse Lab</strong>! Your booking is awaiting confirmation.</p>

      <div class="booking-card">
        <h3 style="margin-top: 0; color: #0f766e;">📋 Booking Details</h3>
        <div class="info-row">
          <span class="info-label">Booking Number</span>
          <span class="info-value"><strong>${booking.booking_number}</strong></span>
        </div>
        <div class="info-row">
          <span class="info-label">Test Name</span>
          <span class="info-value">${booking.test_name}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Test Code</span>
          <span class="info-value">${booking.test_code}</span>
        </div>
        <div class="info-row" style="border-bottom: none;">
          <span class="info-label">Collection Type</span>
          <span class="info-value">${collectionType}</span>
        </div>
      </div>

      <div class="booking-card">
        <h3 style="margin-top: 0; color: #0f766e;">📅 Appointment Details</h3>
        <div class="info-row">
          <span class="info-label">Date</span>
          <span class="info-value">${new Date(booking.preferred_date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Time</span>
          <span class="info-value">${booking.preferred_time}</span>
        </div>
        <div class="info-row" style="border-bottom: none;">
          <span class="info-label">Location</span>
          <span class="info-value">${booking.location_name}, ${booking.city}</span>
        </div>
      </div>

      ${booking.preparation_instructions ? `
      <div class="booking-card" style="background: #fef3c7; border-left-color: #f59e0b;">
        <h3 style="margin-top: 0; color: #92400e;">⚠️ Preparation Instructions</h3>
        <p style="margin: 0; color: #78350f;">${booking.preparation_instructions}</p>
      </div>
      ` : ''}

      <div class="price-box">
        <div style="font-size: 16px;">Total Amount</div>
        <div class="price-amount">₹${parseFloat(booking.total_amount).toFixed(2)}</div>
        ${booking.home_collection_charge > 0 ? `
        <div style="font-size: 14px; margin-top: 8px;">
          (Test: ₹${parseFloat(booking.test_price).toFixed(2)} + Home Collection: ₹${parseFloat(booking.home_collection_charge).toFixed(2)})
        </div>
        ` : ''}
      </div>

      <h3 style="color: #0f766e;">📞 Lab Contact</h3>
      <p><strong>Location:</strong> ${booking.location_name}<br>
      <strong>Address:</strong> ${booking.location_address}, ${booking.city}, ${booking.state}<br>
      <strong>Phone:</strong> ${booking.location_phone}</p>

      <p style="color: #64748b; font-size: 14px; margin-top: 30px;">
        Need help? Contact: <strong>+91 7362909907</strong> | <strong>support@neuroverse.com</strong>
      </p>
    </div>

    <div class="footer">
      <p><strong>Neuroverse Lab LLP</strong> - Your Health, Our Priority</p>
      <p style="font-size: 12px;">© 2025 Neuroverse Lab. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `;
};

const getAdminBookingNotificationEmail = (booking) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 30px auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #dc2626 0%, #f59e0b 100%); color: white; padding: 30px; text-align: center; }
    .content { padding: 30px; }
    .alert-box { background: #fee2e2; border-left: 4px solid #dc2626; padding: 20px; margin: 20px 0; border-radius: 8px; }
    .info-row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #e2e8f0; }
    .info-label { font-weight: 600; color: #475569; }
    .footer { background: #f8fafc; padding: 20px; text-align: center; color: #64748b; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🚨 New Test Booking</h1>
      <p>Action Required</p>
    </div>
    
    <div class="content">
      <div class="alert-box">
        <h3 style="margin-top: 0;">⚡ New Booking Alert</h3>
        <p style="margin: 0;">New test booking received - requires confirmation</p>
      </div>

      <h3>Booking Information</h3>
      <div class="info-row"><span class="info-label">Booking #</span><span><strong>${booking.booking_number}</strong></span></div>
      <div class="info-row"><span class="info-label">Patient</span><span>${booking.patient_name}</span></div>
      <div class="info-row"><span class="info-label">Phone</span><span>${booking.patient_phone}</span></div>
      <div class="info-row"><span class="info-label">Test</span><span>${booking.test_name}</span></div>
      <div class="info-row"><span class="info-label">Date</span><span>${new Date(booking.preferred_date).toLocaleDateString('en-IN')}</span></div>
      <div class="info-row"><span class="info-label">Time</span><span>${booking.preferred_time}</span></div>
      <div class="info-row"><span class="info-label">Collection</span><span>${booking.collection_type === 'home' ? 'Home' : 'Lab'}</span></div>
      <div class="info-row" style="border-bottom: none;"><span class="info-label">Amount</span><span><strong>₹${parseFloat(booking.total_amount).toFixed(2)}</strong></span></div>

      ${booking.special_instructions ? `<p><strong>Special Instructions:</strong> ${booking.special_instructions}</p>` : ''}
    </div>

    <div class="footer">
      <p><strong>Neuroverse Lab Admin</strong></p>
      <p style="font-size: 12px;">© 2025 Neuroverse Lab</p>
    </div>
  </div>
</body>
</html>
  `;
};

const getBookingStatusUpdateEmail = (booking, oldStatus, newStatus) => {
  const statusMessages = {
    confirmed: { title: '✅ Booking Confirmed', message: 'Your booking has been confirmed!', color: '#22c55e' },
    sample_collected: { title: '🩸 Sample Collected', message: 'Sample collected and sent for testing', color: '#0ea5e9' },
    in_progress: { title: '⚗️ Testing In Progress', message: 'Your sample is being analyzed', color: '#f59e0b' },
    completed: { title: '🎉 Report Ready', message: 'Your test report is ready!', color: '#0f766e' },
    cancelled: { title: '❌ Booking Cancelled', message: 'Your booking has been cancelled', color: '#dc2626' }
  };

  const statusInfo = statusMessages[newStatus] || statusMessages.confirmed;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 30px auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
    .header { background: ${statusInfo.color}; color: white; padding: 30px; text-align: center; }
    .content { padding: 30px; }
    .status-box { background: #f8fafc; border-left: 4px solid ${statusInfo.color}; padding: 20px; margin: 20px 0; border-radius: 8px; }
    .footer { background: #f8fafc; padding: 20px; text-align: center; color: #64748b; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${statusInfo.title}</h1>
      <p>Booking #${booking.booking_number}</p>
    </div>
    <div class="content">
      <p>Dear <strong>${booking.patient_name}</strong>,</p>
      <p>${statusInfo.message}</p>
      <div class="status-box">
        <h3 style="margin-top: 0;">Status Update</h3>
        <p><strong>Previous:</strong> ${oldStatus.toUpperCase()}<br><strong>Current:</strong> ${newStatus.toUpperCase()}</p>
      </div>
      ${booking.admin_notes ? `<p style="background: #fef3c7; padding: 15px; border-radius: 8px;"><strong>Note:</strong> ${booking.admin_notes}</p>` : ''}
      ${newStatus === 'completed' && booking.report_url ? `<p style="text-align: center;"><a href="${booking.report_url}" style="background: ${statusInfo.color}; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; display: inline-block;">📄 Download Report</a></p>` : ''}
    </div>
    <div class="footer">
      <p><strong>Neuroverse Lab</strong></p>
      <p style="font-size: 12px;">© 2025 Neuroverse Lab</p>
    </div>
  </div>
</body>
</html>
  `;
};

// ==================== HELPER FUNCTIONS ====================

const generateBookingNumber = () => {
  const timestamp = Date.now().toString();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `TB${timestamp}${random}`;
};

const sendEmail = async (to, subject, html) => {
  try {
    if (!to || !process.env.EMAIL_USER) {
      console.log('⚠️ Email not configured or no recipient');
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

const sendSMS = async (to, message) => {
  try {
    if (!to || !process.env.TWILIO_ACCOUNT_SID) {
      console.log('⚠️ SMS not configured');
      return;
    }

    const result = await twilioClient.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: `+91${to}`,
    });

    console.log('✅ SMS sent:', result.sid);
    return result;
  } catch (error) {
    console.error('❌ SMS error:', error.message);
  }
};

// ==================== USER ENDPOINTS ====================

// ✅ 1. Create Test Booking - FULLY FIXED
exports.createTestBooking = async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    const userId = req.user?.id || null;
    const {
      test_id, location_id, patient_name, patient_phone, patient_email,
      patient_age, patient_gender, collection_type, preferred_date,
      preferred_time, special_instructions, payment_method = 'cash'
    } = req.body;

    console.log('📥 Test booking request:', { userId, test_id, location_id, collection_type });

    // Validation
    if (!test_id) return res.status(400).json({ success: false, message: 'Test ID required' });
    if (!location_id) return res.status(400).json({ success: false, message: 'Location required' });
    if (!patient_name?.trim()) return res.status(400).json({ success: false, message: 'Patient name required' });
    if (!patient_phone?.trim()) return res.status(400).json({ success: false, message: 'Phone required' });
    if (!collection_type || !['home', 'lab'].includes(collection_type)) {
      return res.status(400).json({ success: false, message: 'Invalid collection type' });
    }
    if (!preferred_date) return res.status(400).json({ success: false, message: 'Preferred date required' });
    if (!preferred_time) return res.status(400).json({ success: false, message: 'Preferred time required' });

    await connection.beginTransaction();

    // ✅ FIXED: Get test details with CORRECT JOIN using test_id column
    const [tests] = await connection.query(`
      SELECT 
        dt.*, 
        tlm.price_override,
        COALESCE(tlm.price_override, dt.discounted_price, dt.base_price) as final_price,
        ll.name as location_name, ll.city, ll.state, ll.address as location_address,
        ll.phone as location_phone
      FROM diagnostic_tests dt
      LEFT JOIN test_location_mapping tlm ON dt.id = tlm.test_id AND tlm.location_id = ?
      LEFT JOIN lab_locations ll ON ll.id = ?
      WHERE dt.id = ? AND dt.is_active = TRUE
    `, [location_id, location_id, test_id]);

    if (tests.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Test not found or inactive' });
    }

    const test = tests[0];
    console.log('✅ Test found:', test.test_name, 'Price:', test.final_price);

    // ✅ FIXED: Check location availability using test_id column
    const [locationMapping] = await connection.query(
      'SELECT * FROM test_location_mapping WHERE test_id = ? AND location_id = ? AND is_available = TRUE',
      [test_id, location_id]
    );

    if (locationMapping.length === 0) {
      await connection.rollback();
      console.log('❌ Location mapping not found:', { test_id, location_id });
      return res.status(400).json({ 
        success: false, 
        message: 'Test not available at selected location. Please choose another location.' 
      });
    }

    console.log('✅ Location mapping found:', locationMapping[0]);

    // Check home collection availability
    if (collection_type === 'home' && test.is_home_collection_available !== 1) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Home collection not available for this test' });
    }

    // Calculate pricing
    const testPrice = parseFloat(test.final_price) || 0;
    const homeCollectionCharge = collection_type === 'home' ? (parseFloat(test.home_collection_charge) || 100) : 0;
    const totalAmount = testPrice + homeCollectionCharge;
    const bookingNumber = generateBookingNumber();

    console.log('💰 Pricing:', { testPrice, homeCollectionCharge, totalAmount });

    // ✅ FIXED: Insert booking with test_id (renamed from id to test_id in INSERT)
    const [result] = await connection.query(`
      INSERT INTO test_bookings (
        booking_number, user_id, test_id, location_id,
        patient_name, patient_phone, patient_email, patient_age, patient_gender,
        collection_type, booking_date, booking_time, special_instructions,
        final_amount, home_collection_charge, total_amount,
        payment_method, payment_status, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
    `, [
      bookingNumber, userId, test_id, location_id,
      patient_name.trim(), patient_phone.trim(), patient_email ? patient_email.trim() : null,
      patient_age ? parseInt(patient_age) : null, patient_gender || null,
      collection_type, preferred_date, preferred_time, special_instructions ? special_instructions.trim() : null,
      testPrice, homeCollectionCharge, totalAmount,
      payment_method, 'pending', 'pending'
    ]);

    await connection.commit();

    // ✅ FIXED: Fetch complete booking using test_id
    const [bookings] = await connection.query(`
      SELECT tb.*, dt.test_name, dt.test_code, dt.sample_type, dt.preparation_instructions,
             ll.name as location_name, ll.address as location_address, ll.city, ll.state, ll.phone as location_phone
      FROM test_bookings tb
      LEFT JOIN diagnostic_tests dt ON tb.test_id = dt.id
      LEFT JOIN lab_locations ll ON tb.location_id = ll.id
      WHERE tb.id = ?
    `, [result.insertId]);

    const bookingData = bookings[0];
    console.log('✅ Booking created:', bookingNumber);

    // Send notifications asynchronously
    setImmediate(async () => {
      try {
        // User notifications
        if (bookingData.patient_email) {
          await sendEmail(
            bookingData.patient_email,
            `🧪 Test Booking Confirmation - ${bookingNumber}`,
            getUserBookingConfirmationEmail(bookingData)
          );
        }

        if (bookingData.patient_phone) {
          const userSMS = `🧪 Neuroverse Lab - Booking Confirmed!\n\nBooking #: ${bookingNumber}\nTest: ${bookingData.test_name}\nDate: ${new Date(bookingData.preferred_date).toLocaleDateString('en-IN')}\nTime: ${bookingData.preferred_time}\nAmount: ₹${parseFloat(bookingData.total_amount).toFixed(2)}\n\nCall: +91 7362909907`;
          await sendSMS(bookingData.patient_phone, userSMS);
        }

        // Admin notifications
        const adminEmail = process.env.ADMIN_EMAIL || 'admin@neuroverse.com';
        await sendEmail(
          adminEmail,
          `🚨 New Test Booking - ${bookingNumber}`,
          getAdminBookingNotificationEmail(bookingData)
        );

        if (process.env.ADMIN_PHONE) {
          const adminSMS = `🚨 New Booking!\n#${bookingNumber}\nPatient: ${bookingData.patient_name}\nTest: ${bookingData.test_name}\nDate: ${new Date(bookingData.preferred_date).toLocaleDateString('en-IN')}\nAmount: ₹${parseFloat(bookingData.total_amount).toFixed(2)}`;
          await sendSMS(process.env.ADMIN_PHONE.replace('+91', ''), adminSMS);
        }
      } catch (error) {
        console.error('⚠️ Notification error:', error.message);
      }
    });

    res.status(201).json({
      success: true,
      message: 'Test booking created successfully! Awaiting confirmation.',
      data: bookingData
    });

  } catch (error) {
    await connection.rollback();
    console.error('❌ Booking error:', error);
    res.status(500).json({ success: false, message: 'Booking failed: ' + error.message });
  } finally {
    connection.release();
  }
};

// ✅ 2. Get User's Bookings - FIXED
exports.getUserBookings = async (req, res) => {
  try {
    const userId = req.user.id;

    const [bookings] = await db.query(`
      SELECT tb.*, dt.test_name, dt.test_code, dt.sample_type,
             ll.name as location_name, ll.city, ll.phone as location_phone
      FROM test_bookings tb
      LEFT JOIN diagnostic_tests dt ON tb.test_id = dt.id
      LEFT JOIN lab_locations ll ON tb.location_id = ll.id
      WHERE tb.user_id = ?
      ORDER BY tb.created_at DESC
    `, [userId]);

    res.json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch bookings' });
  }
};

// ✅ 3. Get Booking Details - FIXED
exports.getBookingDetails = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const userId = req.user?.id;

    let query = `
      SELECT tb.*, dt.test_name, dt.test_code, dt.sample_type, dt.description, dt.preparation_instructions, dt.report_delivery_time,
             ll.name as location_name, ll.address as location_address, ll.city, ll.state, ll.zip_code,
             ll.phone as location_phone, ll.email as location_email
      FROM test_bookings tb
      LEFT JOIN diagnostic_tests dt ON tb.test_id = dt.id
      LEFT JOIN lab_locations ll ON tb.location_id = ll.id
      WHERE tb.id = ?
    `;

    const params = [bookingId];
    if (userId) {
      query += ' AND tb.user_id = ?';
      params.push(userId);
    }

    const [bookings] = await db.query(query, params);

    if (bookings.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    res.json({ success: true, data: bookings[0] });
  } catch (error) {
    console.error('Get booking details error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch details' });
  }
};

// 4. Cancel Booking
exports.cancelBooking = async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    const { bookingId } = req.params;
    const userId = req.user.id;
    const { cancellation_reason } = req.body;

    await connection.beginTransaction();

    const [bookings] = await connection.query(
      'SELECT * FROM test_bookings WHERE id = ? AND user_id = ?',
      [bookingId, userId]
    );

    if (bookings.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const booking = bookings[0];

    if (['completed', 'cancelled'].includes(booking.status)) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: `Cannot cancel ${booking.status} booking` });
    }

    await connection.query(
      `UPDATE test_bookings SET status = 'cancelled', cancellation_reason = ?, updated_at = NOW() WHERE id = ?`,
      [cancellation_reason || 'Cancelled by user', bookingId]
    );

    await connection.commit();

    res.json({ success: true, message: 'Booking cancelled successfully' });
  } catch (error) {
    await connection.rollback();
    console.error('Cancel error:', error);
    res.status(500).json({ success: false, message: 'Failed to cancel booking' });
  } finally {
    connection.release();
  }
};

// ==================== ADMIN ENDPOINTS ====================

// ✅ 5. Get All Bookings - FIXED
exports.getAllBookings = async (req, res) => {
  try {
    const { status, search, from_date, to_date, location_id } = req.query;

    let query = `
      SELECT tb.*, dt.test_name, dt.test_code, ll.name as location_name, ll.city,
             u.name as user_name, u.email as user_email
      FROM test_bookings tb
      LEFT JOIN diagnostic_tests dt ON tb.test_id = dt.id
      LEFT JOIN lab_locations ll ON tb.location_id = ll.id
      LEFT JOIN users u ON tb.user_id = u.id
      WHERE 1=1
    `;

    const params = [];

    if (status) {
      query += ' AND tb.status = ?';
      params.push(status);
    }

    if (search) {
      query += ' AND (tb.booking_number LIKE ? OR tb.patient_name LIKE ? OR tb.patient_phone LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (from_date) {
      query += ' AND tb.preferred_date >= ?';
      params.push(from_date);
    }

    if (to_date) {
      query += ' AND tb.preferred_date <= ?';
      params.push(to_date);
    }

    if (location_id) {
      query += ' AND tb.location_id = ?';
      params.push(location_id);
    }

    query += ' ORDER BY tb.created_at DESC';

    const [bookings] = await db.query(query, params);

    res.json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    console.error('Get all bookings error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch bookings' });
  }
};

// ✅ 6. Update Booking Status - FIXED
exports.updateBookingStatus = async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    const { bookingId } = req.params;
    const { status, admin_notes } = req.body;

    const validStatuses = ['pending', 'confirmed', 'sample_collected', 'in_progress', 'completed', 'cancelled'];
    
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    await connection.beginTransaction();

    const [bookings] = await connection.query('SELECT * FROM test_bookings WHERE id = ?', [bookingId]);

    if (bookings.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const oldStatus = bookings[0].status;

    await connection.query(
      `UPDATE test_bookings SET status = ?, admin_notes = ?, updated_at = NOW() WHERE id = ?`,
      [status, admin_notes || null, bookingId]
    );

    await connection.commit();

    // Fetch updated booking
    const [updated] = await connection.query(`
      SELECT tb.*, dt.test_name, dt.test_code, dt.preparation_instructions,
             ll.name as location_name, ll.city
      FROM test_bookings tb
      LEFT JOIN diagnostic_tests dt ON tb.test_id = dt.id
      LEFT JOIN lab_locations ll ON tb.location_id = ll.id
      WHERE tb.id = ?
    `, [bookingId]);

    const updatedBooking = updated[0];

    console.log(`✅ Status updated: ${oldStatus} → ${status}`);

    // Send status update notifications
    setImmediate(async () => {
      try {
        if (updatedBooking.patient_email) {
          await sendEmail(
            updatedBooking.patient_email,
            `📋 Booking Status Update - ${updatedBooking.booking_number}`,
            getBookingStatusUpdateEmail(updatedBooking, oldStatus, status)
          );
        }

        if (updatedBooking.patient_phone) {
          const statusMessages = {
            confirmed: `✅ Booking #${updatedBooking.booking_number} CONFIRMED! See you on ${new Date(updatedBooking.preferred_date).toLocaleDateString('en-IN')}`,
            sample_collected: `🩸 Sample collected for #${updatedBooking.booking_number}`,
            in_progress: `⚗️ Test #${updatedBooking.booking_number} in progress`,
            completed: `🎉 Report ready for #${updatedBooking.booking_number}! Download now.`,
            cancelled: `❌ Booking #${updatedBooking.booking_number} cancelled`
          };
          const sms = `${statusMessages[status] || 'Status updated'}\n\n- Neuroverse Lab\nCall: +91 7362909907`;
          await sendSMS(updatedBooking.patient_phone, sms);
        }
      } catch (error) {
        console.error('⚠️ Status notification error:', error.message);
      }
    });

    res.json({ success: true, message: 'Status updated successfully', data: updatedBooking });
  } catch (error) {
    await connection.rollback();
    console.error('Update status error:', error);
    res.status(500).json({ success: false, message: 'Failed to update status' });
  } finally {
    connection.release();
  }
};

// 7. Upload Report
exports.uploadReport = async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    const { bookingId } = req.params;
    const { report_url } = req.body;

    if (!report_url) {
      return res.status(400).json({ success: false, message: 'Report URL required' });
    }

    await connection.beginTransaction();

    const [result] = await connection.query(
      `UPDATE test_bookings SET report_url = ?, report_uploaded_at = NOW(), status = 'completed', updated_at = NOW() WHERE id = ?`,
      [report_url, bookingId]
    );

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    await connection.commit();

    console.log(`✅ Report uploaded for booking ${bookingId}`);

    res.json({ success: true, message: 'Report uploaded successfully' });
  } catch (error) {
    await connection.rollback();
    console.error('Upload report error:', error);
    res.status(500).json({ success: false, message: 'Failed to upload report' });
  } finally {
    connection.release();
  }
};

// 8. Get Statistics
exports.getBookingStats = async (req, res) => {
  try {
    const [stats] = await db.query(`
      SELECT 
        COUNT(*) as total_bookings,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
        SUM(CASE WHEN status = 'sample_collected' THEN 1 ELSE 0 END) as sample_collected,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
        SUM(CASE WHEN preferred_date = CURDATE() THEN 1 ELSE 0 END) as today_bookings,
        SUM(total_amount) as total_revenue,
        COUNT(DISTINCT user_id) as total_users
      FROM test_bookings
    `);

    res.json({ success: true, data: stats[0] });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch statistics' });
  }
};



exports.getTodaysTestBookings = async (req, res) => {
  try {
    const userId = req.user.id;

    const query = `
      SELECT 
        tb.id,
        tb.booking_number,
        dt.test_name,
        tb.status,
        tb.collection_type,
        tb.total_amount,
        tb.booking_date,
        tb.booking_time,
        tb.patient_name,
        tb.patient_age,
        tb.patient_gender,
        tb.patient_phone,
        tb.patient_email,
        tb.collection_pincode,
        tb.collection_date,
        tb.collection_time
      FROM test_bookings tb
      INNER JOIN diagnostic_tests dt ON tb.test_id = dt.id
      WHERE tb.user_id = ?
        AND DATE(tb.booking_date) = CURDATE()
        AND tb.status != 'cancelled'
      ORDER BY tb.booking_time DESC
    `;

    const [rows] = await db.execute(query, [userId]);

    return res.status(200).json({
      success: true,
      message: 'Today`s test bookings fetched successfully',
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error('Today test booking error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch today`s test bookings',
    });
  }
};

