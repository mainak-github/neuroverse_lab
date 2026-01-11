const db = require('../../config/database.config');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');

// =============================================================================
// EMAIL CONFIGURATION & TRANSPORTER
// =============================================================================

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
        console.error('❌ Email server connection error:', error);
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

// =============================================================================
// EMAIL TEMPLATES
// =============================================================================

/**
 * Generate Hospital Welcome Email HTML Template
 */
const generateHospitalWelcomeEmailHTML = (hospitalData) => {
  const { hospital_name, email, hospital_code, contact_person_name, specializations } = hospitalData;
  
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Welcome to Neuroverse</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          background-color: #f4f4f4;
        }
        .email-wrapper {
          max-width: 600px;
          margin: 0 auto;
          background-color: #ffffff;
        }
        .header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 40px 30px;
          text-align: center;
        }
        .header-icon {
          font-size: 60px;
          margin-bottom: 15px;
        }
        .header h1 {
          font-size: 28px;
          font-weight: 600;
          margin: 0;
        }
        .content {
          padding: 40px 30px;
          background-color: #ffffff;
        }
        .content h2 {
          color: #333;
          font-size: 24px;
          margin-bottom: 20px;
        }
        .content p {
          color: #555;
          margin-bottom: 15px;
          font-size: 16px;
        }
        .info-box {
          background-color: #f8f9fa;
          border-left: 4px solid #667eea;
          padding: 20px;
          margin: 25px 0;
          border-radius: 4px;
        }
        .info-box h3 {
          color: #667eea;
          font-size: 18px;
          margin-bottom: 15px;
        }
        .info-box p {
          margin-bottom: 8px;
          color: #333;
        }
        .info-box strong {
          color: #667eea;
          margin-right: 8px;
        }
        .status-badge {
          display: inline-block;
          padding: 6px 16px;
          background-color: #fff3cd;
          color: #856404;
          border-radius: 20px;
          font-weight: 600;
          font-size: 14px;
        }
        .features-section {
          background-color: #f8f9fa;
          padding: 25px;
          margin: 25px 0;
          border-radius: 8px;
        }
        .features-section h3 {
          color: #333;
          font-size: 20px;
          margin-bottom: 15px;
        }
        .features-list {
          list-style: none;
          padding-left: 0;
        }
        .features-list li {
          padding: 10px 0;
          padding-left: 30px;
          position: relative;
          color: #555;
        }
        .features-list li:before {
          content: "✓";
          position: absolute;
          left: 0;
          color: #667eea;
          font-weight: bold;
          font-size: 18px;
        }
        .button-container {
          text-align: center;
          margin: 35px 0;
        }
        .button {
          display: inline-block;
          padding: 15px 40px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          text-decoration: none;
          border-radius: 50px;
          font-weight: 600;
          font-size: 16px;
          box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
        }
        .warning-box {
          background-color: #fff3cd;
          border-left: 4px solid #ffc107;
          padding: 20px;
          margin: 25px 0;
          border-radius: 4px;
        }
        .warning-box strong {
          color: #856404;
          display: block;
          margin-bottom: 8px;
        }
        .warning-box p {
          color: #856404;
          margin: 0;
        }
        .support-section {
          background-color: #e3f2fd;
          border-left: 4px solid #2196F3;
          padding: 20px;
          margin: 25px 0;
          border-radius: 4px;
        }
        .support-section strong {
          color: #1565C0;
          display: block;
          margin-bottom: 8px;
        }
        .support-section p {
          color: #1565C0;
          margin: 0;
        }
        .footer {
          background-color: #2c3e50;
          color: #ecf0f1;
          padding: 30px;
          text-align: center;
        }
        .footer strong {
          display: block;
          font-size: 18px;
          margin-bottom: 5px;
        }
        .footer p {
          color: #bdc3c7;
          margin: 5px 0;
          font-size: 14px;
        }
        .footer-links {
          margin-top: 15px;
        }
        .footer-links a {
          color: #667eea;
          text-decoration: none;
          margin: 0 10px;
        }
        .divider {
          height: 1px;
          background-color: #e0e0e0;
          margin: 30px 0;
        }
      </style>
    </head>
    <body>
      <div class="email-wrapper">
        <!-- Header -->
        <div class="header">
          <div class="header-icon">🏥</div>
          <h1>Welcome to Neuroverse Healthcare Network!</h1>
        </div>
        
        <!-- Main Content -->
        <div class="content">
          <h2>Dear ${contact_person_name},</h2>
          
          <p>Thank you for registering <strong>${hospital_name}</strong> with Neuroverse Laboratory Management System. We're excited to have your institution join our healthcare network!</p>
          
          <!-- Registration Details -->
          <div class="info-box">
            <h3>📋 Registration Details</h3>
            <p><strong>Hospital Name:</strong> ${hospital_name}</p>
            <p><strong>Hospital Code:</strong> ${hospital_code}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Contact Person:</strong> ${contact_person_name}</p>
            ${specializations ? `<p><strong>Specializations:</strong> ${Array.isArray(specializations) ? specializations.join(', ') : specializations}</p>` : ''}
            <p><strong>Registration Date:</strong> ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}</p>
            <p><strong>Status:</strong> <span class="status-badge">⏳ Pending Admin Approval</span></p>
          </div>
          
          <!-- Verification Process -->
          <div class="warning-box">
            <strong>⏳ Verification Process</strong>
            <p>Your hospital registration is currently under review. Our admin team will verify your credentials and documents within 24-48 business hours.</p>
            <p style="margin-top: 10px;"><strong>What happens next:</strong></p>
            <p>1. Admin team reviews your registration details</p>
            <p>2. Credentials and documents are verified</p>
            <p>3. You'll receive approval confirmation via email</p>
            <p>4. Once approved, you can access all platform features</p>
          </div>
          
          <div class="divider"></div>
          
          <!-- Platform Features -->
          <div class="features-section">
            <h3>🌟 Platform Features (After Approval)</h3>
            <ul class="features-list">
              <li><strong>Dashboard Access:</strong> Comprehensive hospital management dashboard</li>
              <li><strong>Doctor Management:</strong> Add and manage your medical staff</li>
              <li><strong>Patient Management:</strong> Complete patient records system</li>
              <li><strong>Lab Integration:</strong> Seamless laboratory test management</li>
              <li><strong>Appointment System:</strong> Online appointment booking</li>
              <li><strong>Report Generation:</strong> Digital medical reports and analytics</li>
              <li><strong>Billing System:</strong> Integrated billing and invoicing</li>
              <li><strong>Analytics:</strong> Real-time insights and statistics</li>
            </ul>
          </div>
          
          <!-- Important Information -->
          <div class="info-box">
            <h3>📌 Important Information</h3>
            <p><strong>Login Access:</strong> You can try to login after admin approval</p>
            <p><strong>Documentation:</strong> Keep your license and registration documents ready</p>
            <p><strong>Profile Setup:</strong> Complete your hospital profile after approval</p>
            <p><strong>Support:</strong> Our team is available 24/7 for assistance</p>
          </div>
          
          <!-- CTA Button -->
          <div class="button-container">
            <a href="https://neuroverse.co.in/hospital/login" class="button">Go to Login Page</a>
          </div>
          
          <div class="divider"></div>
          
          <!-- Support Section -->
          <div class="support-section">
            <strong>💡 Need Help?</strong>
            <p>If you have any questions or need assistance with your registration:</p>
            <p>📧 Email: <a href="mailto:support@neuroverse.co.in" style="color: #667eea;">support@neuroverse.co.in</a></p>
            <p>📞 Phone: +91 XXXX-XXXXXX (Mon-Sat, 9 AM - 7 PM IST)</p>
            <p>🌐 Website: <a href="https://neuroverse.co.in" style="color: #667eea;">www.neuroverse.co.in</a></p>
          </div>
          
          <p style="margin-top: 30px; color: #777; font-size: 14px;">
            <strong>Note:</strong> This is an automated message from Neuroverse Enterprise. Please do not reply directly to this email. For support, use the contact information provided above.
          </p>
        </div>
        
        <!-- Footer -->
        <div class="footer">
          <strong>Neuroverse Enterprise</strong>
          <p>Healthcare Network Management System</p>
          <p>Connecting Healthcare Institutions</p>
          <p style="margin-top: 15px;">© ${new Date().getFullYear()} Neuroverse. All rights reserved.</p>
          
          <div class="footer-links">
            <a href="https://neuroverse.co.in">Visit Website</a> |
            <a href="https://neuroverse.co.in/privacy-policy">Privacy Policy</a> |
            <a href="https://neuroverse.co.in/terms">Terms of Service</a> |
            <a href="mailto:support@neuroverse.co.in">Contact Support</a>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
};

/**
 * Generate Hospital Welcome Email Plain Text Version
 */
const generateHospitalWelcomeEmailText = (hospitalData) => {
  const { hospital_name, email, hospital_code, contact_person_name, specializations } = hospitalData;
  
  return `
Welcome to Neuroverse Healthcare Network!

Dear ${contact_person_name},

Thank you for registering ${hospital_name} with Neuroverse Laboratory Management System.

═══════════════════════════════════════════
REGISTRATION DETAILS
═══════════════════════════════════════════
Hospital Name: ${hospital_name}
Hospital Code: ${hospital_code}
Email: ${email}
Contact Person: ${contact_person_name}
${specializations ? `Specializations: ${Array.isArray(specializations) ? specializations.join(', ') : specializations}` : ''}
Registration Date: ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}
Status: ⏳ Pending Admin Approval

═══════════════════════════════════════════
VERIFICATION PROCESS
═══════════════════════════════════════════
Your hospital registration is currently under review. Our admin team will verify your credentials within 24-48 business hours.

What happens next:
1. Admin team reviews your registration details
2. Credentials and documents are verified
3. You'll receive approval confirmation via email
4. Once approved, you can access all platform features

═══════════════════════════════════════════
PLATFORM FEATURES (AFTER APPROVAL)
═══════════════════════════════════════════
✓ Dashboard Access - Hospital management dashboard
✓ Doctor Management - Add and manage medical staff
✓ Patient Management - Complete patient records
✓ Lab Integration - Laboratory test management
✓ Appointment System - Online booking
✓ Report Generation - Digital reports and analytics
✓ Billing System - Integrated billing
✓ Analytics - Real-time insights

Login Page: https://neuroverse.co.in/hospital/login

═══════════════════════════════════════════
NEED HELP?
═══════════════════════════════════════════
Email: support@neuroverse.co.in
Phone: +91 XXXX-XXXXXX (Mon-Sat, 9 AM - 7 PM IST)
Website: www.neuroverse.co.in

© ${new Date().getFullYear()} Neuroverse Enterprise. All rights reserved.
  `.trim();
};

// =============================================================================
// EMAIL SENDING FUNCTION
// =============================================================================

/**
 * Send Welcome Email to Hospital
 */
const sendHospitalWelcomeEmail = async (hospitalData) => {
  if (!emailTransporter) {
    console.error('❌ Email transporter not initialized');
    return { success: false, error: 'Email service not available' };
  }

  const { email, hospital_name, contact_person_name } = hospitalData;

  const mailOptions = {
    from: '"Neuroverse Healthcare Network" <no-reply@neuroverse.co.in>',
    to: email,
    subject: `Welcome to Neuroverse - ${hospital_name} Registration Received`,
    html: generateHospitalWelcomeEmailHTML(hospitalData),
    text: generateHospitalWelcomeEmailText(hospitalData),
    headers: {
      'X-Priority': '1',
      'X-MSMail-Priority': 'High',
      'Importance': 'high',
    },
  };

  try {
    const info = await emailTransporter.sendMail(mailOptions);
    console.log('✅ Hospital welcome email sent successfully:', info.messageId);
    console.log('📧 Email sent to:', email);
    return { 
      success: true, 
      messageId: info.messageId,
      recipient: email 
    };
  } catch (error) {
    console.error('❌ Error sending hospital welcome email:', error);
    return { 
      success: false, 
      error: error.message,
      errorCode: error.code 
    };
  }
};

/**
 * Send Hospital Approval Email
 */
const sendHospitalApprovalEmail = async (hospitalData) => {
  if (!emailTransporter) {
    return { success: false, error: 'Email service not available' };
  }

  const { email, hospital_name, contact_person_name } = hospitalData;

  const mailOptions = {
    from: '"Neuroverse Healthcare Network" <no-reply@neuroverse.co.in>',
    to: email,
    subject: `🎉 ${hospital_name} - Registration Approved!`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #28a745 0%, #20c997 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border: 1px solid #ddd; }
          .button { display: inline-block; padding: 15px 40px; background: #28a745; color: white; text-decoration: none; border-radius: 50px; margin: 20px 0; }
          .footer { background: #333; color: white; padding: 20px; text-align: center; border-radius: 0 0 10px 10px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Registration Approved!</h1>
          </div>
          <div class="content">
            <h2>Congratulations, ${contact_person_name}!</h2>
            <p>Great news! <strong>${hospital_name}</strong> has been successfully verified and approved by our admin team.</p>
            <p>You now have full access to the Neuroverse Healthcare Network platform.</p>
            <center>
              <a href="https://neuroverse.co.in/hospital/login" class="button">Login to Dashboard</a>
            </center>
            <h3>Next Steps:</h3>
            <ul>
              <li>Complete your hospital profile</li>
              <li>Add your medical staff members</li>
              <li>Set up departments and services</li>
              <li>Configure appointment timings</li>
              <li>Start accepting patient appointments</li>
            </ul>
            <p>Welcome aboard!</p>
          </div>
          <div class="footer">
            <p>© ${new Date().getFullYear()} Neuroverse Enterprise. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `
      🎉 Registration Approved!
      
      Congratulations, ${contact_person_name}!
      
      ${hospital_name} has been successfully verified and approved.
      You now have full access to the Neuroverse Healthcare Network platform.
      
      Login: https://neuroverse.co.in/hospital/login
      
      © ${new Date().getFullYear()} Neuroverse Enterprise
    `,
  };

  try {
    const info = await emailTransporter.sendMail(mailOptions);
    console.log('✅ Hospital approval email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending approval email:', error);
    return { success: false, error: error.message };
  }
};

// =============================================================================
// CONTROLLER FUNCTIONS
// =============================================================================

/**
 * @desc    Register a new hospital
 * @route   POST /api/hospital/register
 * @access  Public
 */
exports.registerHospital = async (req, res) => {
  try {
    console.log('🏥 Hospital registration started...');
    
    const {
      hospital_name, hospital_code, registration_number, hospital_type,
      email, password, contact_person_name, contact_person_designation,
      phone, alternate_phone, website, address, city, state, pincode,
      total_beds, icu_beds, general_beds, private_beds, operation_theaters,
      emergency_available, ambulance_available, pharmacy_available,
      lab_available, blood_bank_available, specializations, services,
      accreditation_type, license_number, license_expiry_date,
      consultation_fee_range, payment_methods, accepts_insurance,
      description, documents
    } = req.body;

    // Validate required fields
    if (!hospital_name || !hospital_code || !registration_number || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    // Check if hospital already exists
    console.log('🔍 Checking for existing hospital...');
    const [existing] = await db.query(
      'SELECT id FROM hospitals WHERE email = ? OR hospital_code = ? OR registration_number = ?',
      [email, hospital_code, registration_number]
    );

    if (existing.length > 0) {
      console.log('⚠️ Hospital already exists');
      return res.status(400).json({
        success: false,
        message: 'Hospital with this email, code, or registration number already exists'
      });
    }

    // Hash password
    console.log('🔐 Hashing password...');
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert hospital
    console.log('💾 Saving hospital to database...');
    const [result] = await db.query(
      `INSERT INTO hospitals (
        hospital_name, hospital_code, registration_number, hospital_type,
        email, password, contact_person_name, contact_person_designation,
        phone, alternate_phone, website, address, city, state, pincode,
        total_beds, icu_beds, general_beds, private_beds, operation_theaters,
        emergency_available, ambulance_available, pharmacy_available,
        lab_available, blood_bank_available, specializations, services,
        accreditation_type, license_number, license_expiry_date,
        consultation_fee_range, payment_methods, accepts_insurance,
        description, documents, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
      [
        hospital_name, hospital_code, registration_number, hospital_type,
        email, hashedPassword, contact_person_name, contact_person_designation,
        phone, alternate_phone, website, address, city, state, pincode,
        total_beds || 0, icu_beds || 0, general_beds || 0, private_beds || 0, operation_theaters || 0,
        emergency_available !== false, ambulance_available || false,
        pharmacy_available || false, lab_available || false, blood_bank_available || false,
        JSON.stringify(specializations), JSON.stringify(services),
        accreditation_type, license_number, license_expiry_date,
        consultation_fee_range, JSON.stringify(payment_methods), accepts_insurance || false,
        description, JSON.stringify(documents)
      ]
    );

    const hospitalId = result.insertId;
    console.log(`✅ Hospital saved with ID: ${hospitalId}`);

    // Send welcome email
    console.log('📧 Sending welcome email...');
    const emailResult = await sendHospitalWelcomeEmail({
      hospital_name,
      email,
      hospital_code,
      contact_person_name,
      specializations,
    });

    if (emailResult.success) {
      console.log('✅ Welcome email sent successfully');
    } else {
      console.error('❌ Failed to send welcome email:', emailResult.error);
    }

    const responseData = {
      success: true,
      message: 'Hospital registered successfully! A confirmation email has been sent. Please wait for admin approval.',
      data: { 
        id: hospitalId, 
        hospital_name, 
        hospital_code, 
        email,
        status: 'pending',
        emailSent: emailResult.success,
      }
    };

    if (!emailResult.success) {
      responseData.warning = 'Registration successful but email notification could not be sent. You will be notified once your registration is reviewed.';
    }

    console.log('🎉 Hospital registration completed successfully!');

    return res.status(201).json(responseData);

  } catch (error) {
    console.error('❌ Hospital registration error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to register hospital. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Login hospital
 * @route   POST /api/hospital/login
 * @access  Public
 */
exports.loginHospital = async (req, res) => {
  try {
    console.log('🔐 Hospital login attempt...');
    
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    // Get hospital from database
    console.log(`🔍 Looking up hospital: ${email}`);
    const [hospitals] = await db.query(
      'SELECT * FROM hospitals WHERE email = ?',
      [email]
    );

    if (hospitals.length === 0) {
      console.log('⚠️ Hospital not found');
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const hospital = hospitals[0];

    // Check if approved
    if (hospital.status !== 'approved') {
      console.log(`⚠️ Hospital status: ${hospital.status}`);
      return res.status(403).json({
        success: false,
        message: `Account status: ${hospital.status}. Please wait for admin approval.`
      });
    }

    // Check if active
    if (!hospital.is_active) {
      console.log('🔒 Hospital account is inactive');
      return res.status(403).json({
        success: false,
        message: 'Account is inactive. Please contact support.'
      });
    }

    // Check password
    console.log('🔑 Verifying password...');
    const isPasswordMatch = await bcrypt.compare(password, hospital.password);
    
    if (!isPasswordMatch) {
      console.log('❌ Invalid password');
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Update last login
    console.log('✅ Login successful, updating last login...');
    await db.query('UPDATE hospitals SET last_login = NOW() WHERE id = ?', [hospital.id]);

    // Create JWT token
    const token = jwt.sign(
      {
        id: hospital.id,
        role: 'hospital',
        email: hospital.email,
        hospital_code: hospital.hospital_code
      },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    // Remove password from response
    delete hospital.password;

    console.log(`🎉 Hospital logged in successfully: ${hospital.hospital_name}`);

    return res.json({
      success: true,
      message: 'Login successful',
      token,
      data: hospital
    });

  } catch (error) {
    console.error('❌ Hospital login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Login failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ==================== GET HOSPITAL PROFILE ====================
exports.getHospitalProfile = async (req, res) => {
  try {
    console.log(`📋 Fetching profile for hospital ID: ${req.user.id}`);
    
    const [hospitals] = await db.query(
      'SELECT * FROM hospitals WHERE id = ?',
      [req.user.id]
    );

    if (hospitals.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found'
      });
    }

    const hospital = hospitals[0];
    delete hospital.password;

    // Get departments (optional - if you have this table)
    // const [departments] = await db.query(
    //   'SELECT * FROM hospital_departments WHERE hospital_id = ?',
    //   [hospital.id]
    // );

    // Get timings (optional - if you have this table)
    // const [timings] = await db.query(
    //   'SELECT * FROM hospital_timings WHERE hospital_id = ?',
    //   [hospital.id]
    // );

    // Get doctors count (optional - if you have this table)
    // const [doctorsCount] = await db.query(
    //   'SELECT COUNT(*) as total FROM hospital_doctors WHERE hospital_id = ? AND is_active = TRUE',
    //   [hospital.id]
    // );

    console.log('✅ Profile fetched successfully');

    return res.json({
      success: true,
      data: hospital
    });

  } catch (error) {
    console.error('❌ Get hospital profile error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ==================== UPDATE HOSPITAL PROFILE ====================
exports.updateHospitalProfile = async (req, res) => {
  try {
    console.log(`✏️ Updating profile for hospital ID: ${req.user.id}`);
    
    const allowedFields = [
      'hospital_name', 'contact_person_name', 'contact_person_designation',
      'phone', 'alternate_phone', 'website', 'address', 'city', 'state', 'pincode',
      'total_beds', 'icu_beds', 'general_beds', 'private_beds', 'operation_theaters',
      'emergency_available', 'ambulance_available', 'pharmacy_available',
      'lab_available', 'blood_bank_available', 'specializations', 'services',
      'consultation_fee_range', 'payment_methods', 'accepts_insurance',
      'description', 'logo_url', 'images'
    ];

    const updates = {};
    Object.keys(req.body).forEach(key => {
      if (allowedFields.includes(key)) {
        if (['specializations', 'services', 'payment_methods', 'images'].includes(key)) {
          updates[key] = JSON.stringify(req.body[key]);
        } else {
          updates[key] = req.body[key];
        }
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields to update'
      });
    }

    const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = [...Object.values(updates), req.user.id];

    await db.query(
      `UPDATE hospitals SET ${setClause} WHERE id = ?`,
      values
    );

    console.log('✅ Profile updated successfully');

    return res.json({
      success: true,
      message: 'Profile updated successfully'
    });

  } catch (error) {
    console.error('❌ Update hospital profile error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ==================== ADMIN: GET ALL HOSPITALS ====================
exports.getAllHospitals = async (req, res) => {
  try {
    const { status, city, hospital_type } = req.query;
    let query = 'SELECT * FROM hospitals WHERE 1=1';
    const params = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (city) {
      query += ' AND city = ?';
      params.push(city);
    }

    if (hospital_type) {
      query += ' AND hospital_type = ?';
      params.push(hospital_type);
    }

    query += ' ORDER BY created_at DESC';

    const [hospitals] = await db.query(query, params);

    // Remove passwords
    hospitals.forEach(hospital => delete hospital.password);

    res.json({
      success: true,
      count: hospitals.length,
      data: hospitals
    });
  } catch (error) {
    console.error('Get all hospitals error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch hospitals'
    });
  }
};

// ==================== ADMIN: GET PENDING HOSPITALS ====================
exports.getPendingHospitals = async (req, res) => {
  try {
    const [hospitals] = await db.query(
      `SELECT * FROM hospitals WHERE status = 'pending' ORDER BY created_at DESC`
    );

    hospitals.forEach(hospital => delete hospital.password);

    res.json({
      success: true,
      count: hospitals.length,
      data: hospitals
    });
  } catch (error) {
    console.error('Get pending hospitals error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending hospitals'
    });
  }
};

// ==================== ADMIN: APPROVE HOSPITAL ====================
exports.approveHospital = async (req, res) => {
  try {
    console.log(`✅ Approving hospital ID: ${req.params.id}`);

    // Get hospital details for email
    const [hospitals] = await db.query(
      'SELECT hospital_name, email, contact_person_name FROM hospitals WHERE id = ?',
      [req.params.id]
    );

    if (hospitals.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found'
      });
    }

    const hospital = hospitals[0];

    // Update hospital status
    await db.query(
      `UPDATE hospitals SET status = 'approved', is_verified = TRUE, 
       approved_by = ?, approved_at = NOW() WHERE id = ?`,
      [req.user.id, req.params.id]
    );

    // Send approval email
    const emailResult = await sendHospitalApprovalEmail({
      hospital_name: hospital.hospital_name,
      email: hospital.email,
      contact_person_name: hospital.contact_person_name,
    });

    console.log('✅ Hospital approved successfully');

    res.json({
      success: true,
      message: 'Hospital approved successfully',
      emailSent: emailResult.success,
    });
  } catch (error) {
    console.error('Approve hospital error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve hospital'
    });
  }
};

// ==================== ADMIN: REJECT HOSPITAL ====================
exports.rejectHospital = async (req, res) => {
  try {
    const { rejection_reason } = req.body;

    await db.query(
      `UPDATE hospitals SET status = 'rejected', rejection_reason = ? WHERE id = ?`,
      [rejection_reason, req.params.id]
    );

    res.json({
      success: true,
      message: 'Hospital rejected'
    });
  } catch (error) {
    console.error('Reject hospital error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reject hospital'
    });
  }
};

// ==================== ADMIN: DELETE HOSPITAL ====================
exports.deleteHospital = async (req, res) => {
  try {
    await db.query('DELETE FROM hospitals WHERE id = ?', [req.params.id]);
    
    res.json({
      success: true,
      message: 'Hospital deleted successfully'
    });
  } catch (error) {
    console.error('Delete hospital error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete hospital'
    });
  }
};

// Export email functions
module.exports.emailFunctions = {
  sendHospitalWelcomeEmail,
  sendHospitalApprovalEmail,
};
