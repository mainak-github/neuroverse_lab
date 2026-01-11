const express = require('express');
const router = express.Router();
const db = require('../../config/database.config');
const { protect } = require('../middleware/auth.middleware');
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

    transporter.verify((error, success) => {
      if (error) {
        console.error('❌ Email configuration error:', error);
      } else {
        console.log('✅ Email server is ready to send messages');
      }
    });

    return transporter;
  } catch (error) {
    console.error('❌ Failed to create email transporter:', error);
    return null;
  }
};

const emailTransporter = createEmailTransporter();

// ============================================
// HELPER FUNCTIONS
// ============================================
function generateAppointmentNumber() {
  const prefix = 'APT';
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${prefix}${timestamp}${random}`;
}

// ============================================
// EMAIL TEMPLATES
// ============================================

/**
 * ✅ Send booking confirmation email to user
 */
async function sendUserBookingEmail(appointment, userEmail) {
  if (!emailTransporter) {
    console.error('❌ Email transporter not initialized');
    return false;
  }

  const isOnline = appointment.appointment_mode === 'online';
  const modeText = isOnline ? '💻 ONLINE CONSULTATION' : '🏥 OFFLINE - CHAMBER VISIT';
  const modeColor = isOnline ? '#1890ff' : '#52c41a';

  const mailOptions = {
    from: '"Neuroverse Healthcare" <no-reply@neuroverse.co.in>',
    to: userEmail,
    subject: `${isOnline ? '💻' : '🏥'} Appointment Booked - ${appointment.appointment_number}`,
    html: `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; line-height: 1.6; color: #333; background-color: #f4f4f4; }
    .email-wrapper { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
    .header { background: linear-gradient(135deg, ${modeColor} 0%, ${isOnline ? '#096dd9' : '#389e0d'} 100%); color: white; padding: 40px 30px; text-align: center; }
    .header-icon { font-size: 60px; margin-bottom: 15px; }
    .header h1 { font-size: 28px; font-weight: 600; margin: 0; }
    .mode-badge { background: rgba(255,255,255,0.3); padding: 8px 20px; border-radius: 20px; display: inline-block; margin-top: 10px; font-size: 14px; font-weight: 600; }
    .content { padding: 40px 30px; background-color: #ffffff; }
    .content h2 { color: #333; font-size: 24px; margin-bottom: 20px; }
    .info-box { background-color: #f8f9fa; border-left: 4px solid ${modeColor}; padding: 20px; margin: 25px 0; border-radius: 4px; }
    .info-box h3 { color: ${modeColor}; font-size: 18px; margin-bottom: 15px; }
    .info-box p { margin-bottom: 8px; color: #333; }
    .info-box strong { color: ${modeColor}; margin-right: 8px; }
    .status-badge { display: inline-block; padding: 8px 16px; background: #ffc107; color: #856404; border-radius: 20px; font-weight: bold; font-size: 14px; }
    .alert { background-color: ${isOnline ? '#e6f7ff' : '#f6ffed'}; border-left: 4px solid ${modeColor}; padding: 20px; margin: 25px 0; border-radius: 4px; }
    .alert strong { color: ${modeColor}; }
    .footer { background-color: #2c3e50; color: #ecf0f1; padding: 30px; text-align: center; }
    .footer strong { display: block; font-size: 18px; margin-bottom: 5px; }
    .footer p { color: #bdc3c7; margin: 5px 0; font-size: 14px; }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <div class="header">
      <div class="header-icon">${isOnline ? '💻' : '🏥'}</div>
      <h1>Appointment Booked!</h1>
      <div class="mode-badge">${modeText}</div>
    </div>
    
    <div class="content">
      <h2>Hello ${appointment.patient_name}!</h2>
      <p>Thank you for booking an appointment with <strong>Neuroverse Healthcare</strong>.</p>
      
      <div class="info-box">
        <h3>📋 Appointment Details</h3>
        <p><strong>Appointment Number:</strong> ${appointment.appointment_number}</p>
        <p><strong>Type:</strong> ${isOnline ? 'Online Video Consultation' : 'Offline Chamber Visit'}</p>
        <p><strong>Doctor:</strong> Dr. ${appointment.doctor_name}</p>
        <p><strong>Specialization:</strong> ${appointment.specialization}</p>
        <p><strong>Date:</strong> ${new Date(appointment.appointment_date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        <p><strong>Time:</strong> ${appointment.appointment_time}</p>
        <p><strong>Consultation Fee:</strong> ₹${appointment.consultation_fee || 500}</p>
        <p><strong>Status:</strong> <span class="status-badge">⏳ PENDING APPROVAL</span></p>
      </div>
      
      <div class="alert">
        ${isOnline ? `
          <strong>📹 Online Video Consultation:</strong><br>
          You will receive a video consultation link via email after the doctor confirms your appointment. Please ensure you have:
          <ul style="margin: 10px 0 0 20px;">
            <li>Stable internet connection</li>
            <li>Camera and microphone enabled</li>
            <li>Quiet environment for consultation</li>
          </ul>
        ` : `
          <strong>🏥 Chamber Visit:</strong><br>
          Please visit the doctor's chamber at the scheduled time. <strong>Chamber address will be shared via email after doctor confirmation.</strong>
          <ul style="margin: 10px 0 0 20px;">
            <li>Arrive 15 minutes early</li>
            <li>Bring ID proof and previous medical records</li>
            <li>Wear a mask if required</li>
          </ul>
        `}
      </div>
      
      <p style="margin-top: 25px;"><strong>⏳ Next Steps:</strong></p>
      <p>Your appointment is pending approval. You will receive a confirmation email once the doctor approves your request.</p>
      
      <p style="margin-top: 25px;"><strong>Need Help?</strong></p>
      <p>Contact us: <a href="tel:+917362909907" style="color: ${modeColor};">+91 7362909907</a> | <a href="mailto:support@neuroverse.co.in" style="color: ${modeColor};">support@neuroverse.co.in</a></p>
    </div>
    
    <div class="footer">
      <strong>Neuroverse Healthcare</strong>
      <p>Your Health, Our Priority</p>
      <p>© ${new Date().getFullYear()} Neuroverse. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
    `,
  };

  try {
    await emailTransporter.sendMail(mailOptions);
    console.log(`✅ Booking email sent to: ${userEmail}`);
    return true;
  } catch (error) {
    console.error('❌ Email error:', error.message);
    return false;
  }
}

/**
 * ✅ Send appointment confirmation email with chamber address (after doctor approval)
 */
async function sendConfirmationWithChamberAddress(appointment, userEmail) {
  if (!emailTransporter) return false;

  const isOnline = appointment.appointment_mode === 'online';
  const modeColor = isOnline ? '#1890ff' : '#52c41a';

  const mailOptions = {
    from: '"Neuroverse Healthcare" <no-reply@neuroverse.co.in>',
    to: userEmail,
    subject: `✅ Appointment Confirmed - ${appointment.appointment_number}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; background: #f4f4f4; }
    .container { max-width: 600px; margin: 0 auto; background: #fff; }
    .header { background: linear-gradient(135deg, #52c41a 0%, #389e0d 100%); color: white; padding: 40px; text-align: center; }
    .header h1 { font-size: 32px; margin: 10px 0; }
    .content { padding: 30px; }
    .info-box { background: #f6ffed; border-left: 4px solid #52c41a; padding: 20px; margin: 20px 0; border-radius: 8px; }
    .info-box p { margin: 8px 0; }
    .info-box strong { color: #52c41a; }
    .address-box { background: #fff7e6; border: 2px solid #faad14; padding: 20px; margin: 20px 0; border-radius: 8px; }
    .address-box h3 { color: #d46b08; margin-bottom: 10px; }
    .status-confirmed { background: #52c41a; color: white; padding: 8px 20px; border-radius: 20px; display: inline-block; font-weight: bold; }
    .footer { background: #2c3e50; color: #ecf0f1; padding: 30px; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div style="font-size: 60px;">✅</div>
      <h1>Appointment Confirmed!</h1>
    </div>
    
    <div class="content">
      <h2>Great News, ${appointment.patient_name}!</h2>
      <p>Your appointment has been <strong>confirmed</strong> by Dr. ${appointment.doctor_name}.</p>
      
      <div class="info-box">
        <h3 style="color: #52c41a; margin-bottom: 15px;">📋 Confirmed Appointment Details</h3>
        <p><strong>Appointment Number:</strong> ${appointment.appointment_number}</p>
        <p><strong>Type:</strong> ${isOnline ? '💻 Online Video Consultation' : '🏥 Offline Chamber Visit'}</p>
        <p><strong>Doctor:</strong> Dr. ${appointment.doctor_name}</p>
        <p><strong>Specialization:</strong> ${appointment.specialization}</p>
        <p><strong>Date:</strong> ${new Date(appointment.appointment_date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        <p><strong>Time:</strong> ${appointment.appointment_time}</p>
        <p><strong>Fee:</strong> ₹${appointment.consultation_fee}</p>
        <p><strong>Status:</strong> <span class="status-confirmed">✓ CONFIRMED</span></p>
      </div>
      
      ${isOnline ? `
        <div class="address-box" style="background: #e6f7ff; border-color: #1890ff;">
          <h3 style="color: #096dd9;">📹 Online Consultation Link</h3>
          <p><strong>Video Call Link:</strong> <a href="${appointment.consultation_link || 'https://meet.google.com/xyz-abc-def'}" style="color: #1890ff;">${appointment.consultation_link || 'Will be sent 15 minutes before appointment'}</a></p>
          <p style="margin-top: 15px; font-size: 14px; color: #666;">
            <strong>Important:</strong> Join the call 5 minutes before scheduled time. Ensure your camera and microphone are working.
          </p>
        </div>
      ` : `
        <div class="address-box">
          <h3>📍 Chamber Address</h3>
          <p style="font-size: 16px; line-height: 1.8;">
            <strong>${appointment.chamber_address || appointment.hospital_name || 'Chamber address will be provided shortly'}</strong>
          </p>
          <p style="margin-top: 15px; font-size: 14px; color: #666;">
            <strong>⏰ Please arrive 15 minutes early</strong><br>
            Bring your ID proof and any previous medical records.
          </p>
        </div>
      `}
      
      <p style="margin-top: 25px;"><strong>Need to reschedule or cancel?</strong></p>
      <p>Contact us at <a href="tel:+917362909907" style="color: #52c41a;">+91 7362909907</a> or <a href="mailto:support@neuroverse.co.in" style="color: #52c41a;">support@neuroverse.co.in</a></p>
    </div>
    
    <div class="footer">
      <strong>Neuroverse Healthcare</strong>
      <p>© ${new Date().getFullYear()} Neuroverse. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
    `,
  };

  try {
    await emailTransporter.sendMail(mailOptions);
    console.log(`✅ Confirmation email with address sent to: ${userEmail}`);
    return true;
  } catch (error) {
    console.error('❌ Confirmation email error:', error.message);
    return false;
  }
}

/**
 * Send email to doctor about new appointment
 */
async function sendDoctorEmail(appointment, doctorEmail) {
  if (!emailTransporter) return false;

  const isOnline = appointment.appointment_mode === 'online';

  const mailOptions = {
    from: '"Neuroverse Admin" <no-reply@neuroverse.co.in>',
    to: doctorEmail,
    subject: `${isOnline ? '💻 Online' : '🏥 Offline'} Appointment Request - ${appointment.appointment_number}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; background: #f4f4f4; }
    .container { max-width: 650px; margin: 20px auto; background: #fff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { font-size: 28px; margin: 10px 0; }
    .mode-badge { background: rgba(255,255,255,0.3); padding: 6px 16px; border-radius: 15px; display: inline-block; font-size: 13px; }
    .content { padding: 30px; }
    .details { background: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #11998e; }
    .detail-row { padding: 8px 0; border-bottom: 1px solid #e0e0e0; }
    .detail-row:last-child { border-bottom: none; }
    .label { font-weight: bold; color: #11998e; margin-right: 10px; }
    .btn { display: inline-block; padding: 12px 28px; background: #11998e; color: white; text-decoration: none; border-radius: 6px; margin: 10px 5px; font-weight: 600; }
    .footer { background: #f0f0f0; padding: 20px; text-align: center; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div style="font-size: 50px;">${isOnline ? '💻' : '🏥'}</div>
      <h1>New Appointment Request</h1>
      <div class="mode-badge">${isOnline ? 'ONLINE CONSULTATION' : 'OFFLINE CHAMBER VISIT'}</div>
    </div>
    
    <div class="content">
      <h2>Dear Dr. ${appointment.doctor_name},</h2>
      <p>You have received a new ${isOnline ? 'online' : 'offline'} appointment request.</p>
      
      <div class="details">
        <h3 style="color: #11998e; margin-bottom: 15px;">Patient Information</h3>
        <div class="detail-row">
          <span class="label">Appointment #:</span>
          <span>${appointment.appointment_number}</span>
        </div>
        <div class="detail-row">
          <span class="label">Type:</span>
          <span>${isOnline ? '💻 Online Video Call' : '🏥 Offline Chamber Visit'}</span>
        </div>
        <div class="detail-row">
          <span class="label">Patient Name:</span>
          <span>${appointment.patient_name}</span>
        </div>
        <div class="detail-row">
          <span class="label">Phone:</span>
          <span>${appointment.patient_phone}</span>
        </div>
        ${appointment.patient_email ? `
        <div class="detail-row">
          <span class="label">Email:</span>
          <span>${appointment.patient_email}</span>
        </div>
        ` : ''}
        <div class="detail-row">
          <span class="label">Age:</span>
          <span>${appointment.patient_age || 'N/A'}</span>
        </div>
        <div class="detail-row">
          <span class="label">Gender:</span>
          <span>${appointment.patient_gender || 'N/A'}</span>
        </div>
        <div class="detail-row">
          <span class="label">Date:</span>
          <span>${new Date(appointment.appointment_date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
        <div class="detail-row">
          <span class="label">Time:</span>
          <span>${appointment.appointment_time}</span>
        </div>
        ${appointment.reason ? `
        <div class="detail-row">
          <span class="label">Reason:</span>
          <span>${appointment.reason}</span>
        </div>
        ` : ''}
        ${appointment.symptoms ? `
        <div class="detail-row">
          <span class="label">Symptoms:</span>
          <span>${appointment.symptoms}</span>
        </div>
        ` : ''}
      </div>
      
      <div style="text-align: center; margin: 25px 0;">
        <a href="https://neuroverse.co.in/doctor/appointments" class="btn">✅ View & Approve Appointment</a>
      </div>
      
      ${isOnline ? `
        <p style="background: #e6f7ff; padding: 15px; border-left: 4px solid #1890ff; margin: 20px 0;">
          <strong>📹 Online Consultation:</strong> After approval, the patient will receive a video call link. Please ensure you're available at the scheduled time.
        </p>
      ` : `
        <p style="background: #f6ffed; padding: 15px; border-left: 4px solid #52c41a; margin: 20px 0;">
          <strong>🏥 Chamber Visit:</strong> After approval, your chamber address will be shared with the patient automatically.
        </p>
      `}
    </div>
    
    <div class="footer">
      <p><strong>Neuroverse Healthcare</strong></p>
      <p>© ${new Date().getFullYear()} Neuroverse. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
    `,
  };

  try {
    await emailTransporter.sendMail(mailOptions);
    console.log(`✅ Doctor notification email sent to: ${doctorEmail}`);
    return true;
  } catch (error) {
    console.error('❌ Doctor email error:', error.message);
    return false;
  }
}

// ============================================
// ROUTES
// ============================================

// 1. GET Available Slots
router.get('/doctors/:doctorId/slots', protect, async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({ success: false, message: 'Date is required' });
    }

    const appointmentDate = new Date(date);
    const dayOfWeek = appointmentDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

    const [schedules] = await db.query(
      `SELECT * FROM doctor_schedules 
       WHERE doctor_id = ? AND day_of_week = ? AND is_available = 1`,
      [doctorId, dayOfWeek]
    );

    if (schedules.length === 0) {
      return res.json({ success: true, data: [], message: 'Doctor not available on this day' });
    }

    const [leaves] = await db.query(
      `SELECT * FROM doctor_leaves WHERE doctor_id = ? AND leave_date = ?`,
      [doctorId, date]
    );

    if (leaves.length > 0) {
      return res.json({ success: true, data: [], message: 'Doctor is on leave' });
    }

    const schedule = schedules[0];
    const slots = [];
    const startTime = new Date(`1970-01-01T${schedule.start_time}`);
    const endTime = new Date(`1970-01-01T${schedule.end_time}`);
    const slotDuration = schedule.slot_duration;

    while (startTime < endTime) {
      slots.push(startTime.toTimeString().slice(0, 5));
      startTime.setMinutes(startTime.getMinutes() + slotDuration);
    }

    const [bookedSlots] = await db.query(
      `SELECT appointment_time FROM appointments 
       WHERE doctor_id = ? AND appointment_date = ? AND status NOT IN ('cancelled')`,
      [doctorId, date]
    );

    const bookedTimes = bookedSlots.map(b => b.appointment_time.slice(0, 5));
    const availableSlots = slots.filter(slot => !bookedTimes.includes(slot));

    res.json({ success: true, data: availableSlots });

  } catch (error) {
    console.error('Error fetching slots:', error);
    res.status(500).json({ success: false, message: 'Error fetching slots' });
  }
});

// 2. ✅ POST Create Appointment 
router.post('/', protect, async (req, res) => {
  const connection = await db.getConnection();

  try {
    const userId = req.user.id;
    const {
      doctor_id,
      appointment_date,
      appointment_time,
      appointment_mode,
      patient_name,
      patient_phone,
      patient_email,
      patient_age,
      patient_gender,
      reason,
      notes,
      symptoms,
      payment_method = 'cash',
    } = req.body;

    console.log('📥 Booking request:', { userId, doctor_id, appointment_date, appointment_time, appointment_mode });

    // ✅ VALIDATION
    if (!doctor_id) return res.status(400).json({ success: false, message: 'Doctor ID required' });
    if (!appointment_date) return res.status(400).json({ success: false, message: 'Date required' });
    if (!appointment_time) return res.status(400).json({ success: false, message: 'Time required' });
    if (!patient_name || !patient_name.trim()) return res.status(400).json({ success: false, message: 'Patient name required' });
    if (!patient_phone || !patient_phone.trim()) return res.status(400).json({ success: false, message: 'Phone required' });

    if (!['online', 'offline'].includes(appointment_mode)) {
      return res.status(400).json({ success: false, message: 'Invalid appointment mode. Choose online or offline' });
    }

    if (appointment_mode === 'online' && (!patient_email || !patient_email.trim())) {
      return res.status(400).json({ success: false, message: 'Email is required for online consultations' });
    }

    await connection.beginTransaction();

    // ✅ Get doctor details
    const [doctors] = await connection.query(
      `SELECT id, first_name, last_name, email, phone, specialization, hospital_id, hospital, consultation_fee, address, city, state, pincode
       FROM doctors 
       WHERE id = ?`,
      [doctor_id]
    );

    if (doctors.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    const doctor = doctors[0];
    const doctorFullName = `${doctor.first_name} ${doctor.last_name}`;
    const consultationFee = doctor.consultation_fee || 500;

    // ✅ FIX: Only use hospital_id if it's a valid integer, otherwise use NULL
    let hospitalId = null;

    if (doctor.hospital_id && !isNaN(parseInt(doctor.hospital_id))) {
      // Valid integer hospital_id exists
      hospitalId = parseInt(doctor.hospital_id);
    } else if (doctor.hospital && !isNaN(parseInt(doctor.hospital))) {
      // Fallback to hospital field if it's an integer
      hospitalId = parseInt(doctor.hospital);
    }
    // else: hospitalId remains NULL

    const appointmentNumber = generateAppointmentNumber();

    console.log('💾 Creating appointment for:', doctorFullName);
    console.log('🏥 Hospital ID:', hospitalId); // Debug log

    // ✅ Insert appointment with proper hospital_id handling
    const [result] = await connection.query(
      `INSERT INTO appointments (
          appointment_number, user_id, doctor_id, hospital_id,
          appointment_date, appointment_time,
          appointment_mode,
          patient_name, patient_phone, patient_email, patient_age, patient_gender,
          reason, notes, symptoms,
          consultation_fee, total_amount,
          payment_method, payment_status, status,
          slot_duration, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        appointmentNumber,
        userId,
        doctor_id,
        hospitalId, // ✅ NOW PROPERLY HANDLED (INTEGER or NULL)
        appointment_date,
        appointment_time,
        appointment_mode,
        patient_name.trim(),
        patient_phone.trim(),
        patient_email ? patient_email.trim() : null,
        patient_age ? parseInt(patient_age) : null,
        patient_gender || null,
        reason ? reason.trim() : null,
        notes ? notes.trim() : null,
        symptoms ? symptoms.trim() : null,
        consultationFee,
        consultationFee,
        payment_method,
        'unpaid',
        'pending',
        30
      ]
    );

    await connection.commit();

    // ✅ Fetch complete appointment
    const [appointments] = await connection.query(
      `SELECT a.*, 
              CONCAT(d.first_name, ' ', d.last_name) as doctor_name,
              d.email as doctor_email,
              d.specialization,
              CONCAT_WS(', ', d.address, d.city, d.state, d.pincode) as chamber_address,
              COALESCE(h.hospital_name, d.hospital, 'N/A') as hospital_name
       FROM appointments a
       LEFT JOIN doctors d ON a.doctor_id = d.id
       LEFT JOIN hospitals h ON a.hospital_id = h.id
       WHERE a.id = ?`,
      [result.insertId]
    );

    const appointmentData = appointments[0];

    console.log('✅ Appointment created:', appointmentNumber);

    // 📧 Send notifications
    setImmediate(async () => {
      try {
        if (patient_email) {
          await sendUserBookingEmail(appointmentData, patient_email);
        }

        if (appointmentData.doctor_email) {
          await sendDoctorEmail(appointmentData, appointmentData.doctor_email);
        }
      } catch (notifError) {
        console.error('⚠️ Notification error:', notifError.message);
      }
    });

    res.status(201).json({
      success: true,
      message: `${appointment_mode === 'online' ? 'Online' : 'Offline'} appointment booked successfully. Pending approval.`,
      data: appointmentData
    });

  } catch (error) {
    await connection.rollback();
    console.error('❌ Booking error:', error);
    res.status(500).json({ success: false, message: 'Booking failed: ' + error.message });
  } finally {
    connection.release();
  }
});


// 3. GET User's Appointments - FIXED
router.get('/my-appointments', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;

    let query = `
      SELECT a.*, 
             CONCAT(d.first_name, ' ', d.last_name) as doctor_name,
             d.specialization,
             CONCAT_WS(', ', d.address, d.city, d.state) as chamber_address,
             COALESCE(h.hospital_name, d.hospital, 'N/A') as hospital_name
      FROM appointments a
      LEFT JOIN doctors d ON a.doctor_id = d.id
      LEFT JOIN hospitals h ON a.hospital_id = h.id
      WHERE a.user_id = ?
    `;

    const params = [userId];

    if (status) {
      query += ' AND a.status = ?';
      params.push(status);
    }

    query += ' ORDER BY a.appointment_date DESC, a.appointment_time DESC';

    const [appointments] = await db.query(query, params);

    res.json({ success: true, count: appointments.length, data: appointments });

  } catch (error) {
    console.error('❌ Error fetching appointments:', error);
    res.status(500).json({ success: false, message: 'Error fetching appointments' });
  }
});

// 4. GET Today's Appointments - FIXED
router.get('/today', protect, async (req, res) => {
  try {
    const userId = req.user.id;

    const [appointments] = await db.query(
      `SELECT a.*, 
              CONCAT(d.first_name, ' ', d.last_name) as doctor_name,
              d.specialization,
              CONCAT_WS(', ', d.address, d.city, d.state) as chamber_address,
              COALESCE(h.hospital_name, d.hospital, 'N/A') as hospital_name
       FROM appointments a
       LEFT JOIN doctors d ON a.doctor_id = d.id
       LEFT JOIN hospitals h ON a.hospital_id = h.id
       WHERE a.user_id = ? 
       AND a.appointment_date = CURDATE()
       AND a.status IN ('pending', 'confirmed')
       ORDER BY a.appointment_time ASC`,
      [userId]
    );

    res.json({ success: true, count: appointments.length, data: appointments });

  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json({ success: false, message: 'Error fetching today\'s appointments' });
  }
});

// 5. GET Upcoming Appointments - FIXED
router.get('/upcoming', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 20 } = req.query;

    const [appointments] = await db.query(
      `SELECT a.*, 
              CONCAT(d.first_name, ' ', d.last_name) as doctor_name,
              d.specialization,
              d.phone as doctor_phone,
              d.email as doctor_email,
              CONCAT_WS(', ', d.address, d.city, d.state) as chamber_address,
              COALESCE(h.hospital_name, d.hospital, 'N/A') as hospital_name
       FROM appointments a
       LEFT JOIN doctors d ON a.doctor_id = d.id
       LEFT JOIN hospitals h ON a.hospital_id = h.id
       WHERE a.user_id = ? 
       AND a.appointment_date >= CURDATE()
       AND a.status IN ('pending', 'confirmed')
       ORDER BY a.appointment_date ASC, a.appointment_time ASC
       LIMIT ?`,
      [userId, parseInt(limit)]
    );

    res.json({ success: true, count: appointments.length, data: appointments });

  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json({ success: false, message: 'Error fetching upcoming appointments' });
  }
});

// 6. GET User Dashboard Stats
router.get('/dashboard/stats', protect, async (req, res) => {
  try {
    const userId = req.user.id;

    const [stats] = await db.query(
      `SELECT 
        COUNT(*) as total_appointments,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
        COUNT(DISTINCT doctor_id) as unique_doctors,
        COALESCE(SUM(total_amount), 0) as total_spent
       FROM appointments 
       WHERE user_id = ?`,
      [userId]
    );

    const [upcoming] = await db.query(
      `SELECT COUNT(*) as count 
       FROM appointments 
       WHERE user_id = ? 
       AND appointment_date >= CURDATE() 
       AND status IN ('pending', 'confirmed')`,
      [userId]
    );

    res.json({
      success: true,
      data: {
        total_appointments: stats[0].total_appointments || 0,
        pending: stats[0].pending || 0,
        confirmed: stats[0].confirmed || 0,
        completed: stats[0].completed || 0,
        cancelled: stats[0].cancelled || 0,
        unique_doctors: stats[0].unique_doctors || 0,
        total_spent: stats[0].total_spent || 0,
        upcoming_appointments: upcoming[0].count || 0,
      }
    });

  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json({ success: false, message: 'Error fetching stats' });
  }
});

// 7. PUT Cancel Appointment
router.put('/:id/cancel', protect, async (req, res) => {
  const connection = await db.getConnection();

  try {
    const appointmentId = req.params.id;
    const userId = req.user.id;

    await connection.beginTransaction();

    const [appointments] = await connection.query(
      `SELECT * FROM appointments WHERE id = ? AND user_id = ?`,
      [appointmentId, userId]
    );

    if (appointments.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    const appointment = appointments[0];

    if (appointment.status === 'completed' || appointment.status === 'cancelled') {
      await connection.rollback();
      return res.status(400).json({ success: false, message: `Cannot cancel ${appointment.status} appointment` });
    }

    await connection.query(
      `UPDATE appointments SET status = 'cancelled', updated_at = NOW() WHERE id = ?`,
      [appointmentId]
    );

    await connection.commit();

    res.json({ success: true, message: 'Appointment cancelled successfully' });

  } catch (error) {
    await connection.rollback();
    console.error('❌ Error:', error);
    res.status(500).json({ success: false, message: 'Error cancelling appointment' });
  } finally {
    connection.release();
  }
});

// 8. GET Single Appointment - FIXED
router.get('/:id', protect, async (req, res) => {
  try {
    const appointmentId = req.params.id;
    const userId = req.user.id;

    const [appointments] = await db.query(
      `SELECT a.*, 
              CONCAT(d.first_name, ' ', d.last_name) as doctor_name,
              d.specialization,
              d.email as doctor_email,
              d.phone as doctor_phone,
              CONCAT_WS(', ', d.address, d.city, d.state, d.pincode) as chamber_address,
              COALESCE(h.hospital_name, d.hospital, 'N/A') as hospital_name
       FROM appointments a
       LEFT JOIN doctors d ON a.doctor_id = d.id
       LEFT JOIN hospitals h ON a.hospital_id = h.id
       WHERE a.id = ? AND a.user_id = ?`,
      [appointmentId, userId]
    );

    if (appointments.length === 0) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    res.json({ success: true, data: appointments[0] });

  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json({ success: false, message: 'Error fetching appointment' });
  }
});

// ============================================
// ✅ EXPORT FUNCTIONS
// ============================================
module.exports = router;
module.exports.sendConfirmationWithChamberAddress = sendConfirmationWithChamberAddress;
