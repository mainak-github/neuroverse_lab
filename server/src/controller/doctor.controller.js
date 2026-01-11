const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const db = require('../../config/database.config');
const { generateToken } = require('../utils/generateToken');
const fs = require('fs');

// =============================================================================
// EMAIL CONFIGURATION & TRANSPORTER
// =============================================================================

// Create email transporter for cPanel
const createEmailTransporter = () => {
  try {
    const transporter = nodemailer.createTransport({
      host: 'neuroverse.co.in', // Your cPanel domain
      port: 587, // TLS port
      secure: false, // false for TLS
      auth: {
        user: 'no-reply@neuroverse.co.in',
        pass: 'neuroverse@#321',
      },
      tls: {
        rejectUnauthorized: false,
      },
    });

    // Verify connection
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
 * Generate Welcome Email HTML Template
 */
const generateWelcomeEmailHTML = (doctorData) => {
  const { firstName, lastName, email, medicalLicenseNumber, specialization, hospital } = doctorData;
  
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
          display: flex;
          align-items: center;
        }
        .info-box p {
          margin-bottom: 8px;
          color: #333;
        }
        .info-box strong {
          color: #667eea;
          margin-right: 8px;
        }
        .steps-section {
          margin: 30px 0;
        }
        .steps-section h3 {
          color: #333;
          font-size: 20px;
          margin-bottom: 15px;
        }
        .steps-list {
          padding-left: 0;
          list-style: none;
        }
        .steps-list li {
          padding: 12px 0;
          padding-left: 30px;
          position: relative;
          color: #555;
        }
        .steps-list li:before {
          content: "✓";
          position: absolute;
          left: 0;
          color: #667eea;
          font-weight: bold;
          font-size: 18px;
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
          content: "🌟";
          position: absolute;
          left: 0;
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
          transition: transform 0.3s ease;
        }
        .button:hover {
          transform: translateY(-2px);
        }
        .support-section {
          background-color: #fff3cd;
          border-left: 4px solid #ffc107;
          padding: 20px;
          margin: 25px 0;
          border-radius: 4px;
        }
        .support-section strong {
          color: #856404;
          display: block;
          margin-bottom: 8px;
        }
        .support-section p {
          color: #856404;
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
        .footer-links a:hover {
          text-decoration: underline;
        }
        .divider {
          height: 1px;
          background-color: #e0e0e0;
          margin: 30px 0;
        }
        .note {
          background-color: #e3f2fd;
          border-left: 4px solid #2196F3;
          padding: 15px;
          margin: 20px 0;
          border-radius: 4px;
        }
        .note p {
          color: #1565C0;
          margin: 0;
          font-size: 14px;
        }
      </style>
    </head>
    <body>
      <div class="email-wrapper">
        <!-- Header -->
        <div class="header">
          <div class="header-icon">🏥</div>
          <h1>Welcome to Neuroverse Enterprise!</h1>
        </div>
        
        <!-- Main Content -->
        <div class="content">
          <h2>Dear Dr. ${firstName} ${lastName},</h2>
          
          <p>Congratulations! Your registration with <strong>Neuroverse Enterprise Laboratory Management System</strong> has been successfully received. We're thrilled to have you join our community of healthcare professionals.</p>
          
          <!-- Registration Details -->
          <div class="info-box">
            <h3>📋 Your Registration Details</h3>
            <p><strong>Full Name:</strong> Dr. ${firstName} ${lastName}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Medical License:</strong> ${medicalLicenseNumber}</p>
            <p><strong>Specialization:</strong> ${specialization || 'Not specified'}</p>
            <p><strong>Hospital/Clinic:</strong> ${hospital || 'Not specified'}</p>
            <p><strong>Account Status:</strong> <span style="color: #ff9800; font-weight: bold;">Pending Verification</span></p>
            <p><strong>Registration Date:</strong> ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}</p>
          </div>
          
          <!-- What's Next Section -->
          <div class="steps-section">
            <h3>⏳ What Happens Next?</h3>
            <ul class="steps-list">
              <li>Our verification team will review your credentials and documents within <strong>24-48 hours</strong></li>
              <li>You will receive an email notification once your account is approved</li>
              <li>After approval, you can log in and access all platform features</li>
              <li>Our support team is available 24/7 to assist you during this process</li>
            </ul>
          </div>
          
          <div class="divider"></div>
          
          <!-- Platform Features -->
          <div class="features-section">
            <h3>🌟 Platform Features You'll Love</h3>
            <ul class="features-list">
              <li><strong>Patient Management:</strong> Comprehensive patient records and history tracking</li>
              <li><strong>Lab Test Management:</strong> Real-time test ordering and result tracking</li>
              <li><strong>Digital Reports:</strong> Generate and manage lab reports digitally</li>
              <li><strong>Secure Storage:</strong> HIPAA-compliant document storage and management</li>
              <li><strong>Analytics Dashboard:</strong> Insights and statistics for better decision-making</li>
              <li><strong>Mobile Access:</strong> Access the platform from any device, anywhere</li>
            </ul>
          </div>
          
          <!-- CTA Button -->
          <div class="button-container">
            <a href="https://neuroverse.co.in/doctor/login" class="button">Go to Login Page</a>
          </div>
          
          <!-- Important Note -->
          <div class="note">
            <p><strong>📌 Important:</strong> Please keep this email for your records. You'll need your registered email address to log in once your account is verified.</p>
          </div>
          
          <div class="divider"></div>
          
          <!-- Support Section -->
          <div class="support-section">
            <strong>💡 Need Help?</strong>
            <p>If you have any questions or need assistance, our support team is here to help:</p>
            <p>📧 Email: <a href="mailto:support@neuroverse.co.in" style="color: #667eea;">support@neuroverse.co.in</a></p>
            <p>📞 Phone: +91 XXXX-XXXXXX (Mon-Fri, 9 AM - 6 PM IST)</p>
          </div>
          
          <p style="margin-top: 30px; color: #777; font-size: 14px;">
            <strong>Note:</strong> This is an automated message from Neuroverse Enterprise. Please do not reply directly to this email. For support, use the contact information provided above.
          </p>
        </div>
        
        <!-- Footer -->
        <div class="footer">
          <strong>Neuroverse Enterprise</strong>
          <p>Laboratory Management System</p>
          <p>Empowering Healthcare Professionals with Technology</p>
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
 * Generate Welcome Email Plain Text Version
 */
const generateWelcomeEmailText = (doctorData) => {
  const { firstName, lastName, email, medicalLicenseNumber, specialization, hospital } = doctorData;
  
  return `
Welcome to Neuroverse Enterprise!

Dear Dr. ${firstName} ${lastName},

Congratulations! Your registration with Neuroverse Enterprise Laboratory Management System has been successfully received.

═══════════════════════════════════════════
YOUR REGISTRATION DETAILS
═══════════════════════════════════════════
Full Name: Dr. ${firstName} ${lastName}
Email: ${email}
Medical License: ${medicalLicenseNumber}
Specialization: ${specialization || 'Not specified'}
Hospital/Clinic: ${hospital || 'Not specified'}
Account Status: Pending Verification
Registration Date: ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}

═══════════════════════════════════════════
WHAT HAPPENS NEXT?
═══════════════════════════════════════════
✓ Our verification team will review your credentials within 24-48 hours
✓ You will receive an email notification once approved
✓ After approval, you can log in and access all features
✓ Our support team is available 24/7 to assist you

═══════════════════════════════════════════
PLATFORM FEATURES
═══════════════════════════════════════════
🌟 Patient Management - Comprehensive records and history tracking
🌟 Lab Test Management - Real-time test ordering and results
🌟 Digital Reports - Generate and manage lab reports
🌟 Secure Storage - HIPAA-compliant document management
🌟 Analytics Dashboard - Insights for better decisions
🌟 Mobile Access - Access from any device, anywhere

Login Page: https://neuroverse.co.in/doctor/login

═══════════════════════════════════════════
NEED HELP?
═══════════════════════════════════════════
Email: support@neuroverse.co.in
Phone: +91 XXXX-XXXXXX (Mon-Fri, 9 AM - 6 PM IST)

Note: This is an automated message. Please do not reply to this email.

© ${new Date().getFullYear()} Neuroverse Enterprise. All rights reserved.
Website: https://neuroverse.co.in
  `.trim();
};

// =============================================================================
// EMAIL SENDING FUNCTIONS
// =============================================================================

/**
 * Send Welcome Email to Doctor
 */
const sendWelcomeEmail = async (doctorData) => {
  if (!emailTransporter) {
    console.error('❌ Email transporter not initialized');
    return { success: false, error: 'Email service not available' };
  }

  const { email, firstName, lastName } = doctorData;

  const mailOptions = {
    from: '"Neuroverse Enterprise" <no-reply@neuroverse.co.in>',
    to: email,
    subject: `Welcome to Neuroverse - Registration Successful, Dr. ${firstName} ${lastName}`,
    html: generateWelcomeEmailHTML(doctorData),
    text: generateWelcomeEmailText(doctorData),
    headers: {
      'X-Priority': '1',
      'X-MSMail-Priority': 'High',
      'Importance': 'high',
    },
  };

  try {
    const info = await emailTransporter.sendMail(mailOptions);
    console.log('✅ Welcome email sent successfully:', info.messageId);
    console.log('📧 Email sent to:', email);
    return { 
      success: true, 
      messageId: info.messageId,
      recipient: email 
    };
  } catch (error) {
    console.error('❌ Error sending welcome email:', error);
    return { 
      success: false, 
      error: error.message,
      errorCode: error.code 
    };
  }
};

/**
 * Send Account Verification Email (When Admin Approves)
 */
const sendAccountVerificationEmail = async (doctorData) => {
  if (!emailTransporter) {
    return { success: false, error: 'Email service not available' };
  }

  const { email, firstName, lastName } = doctorData;

  const mailOptions = {
    from: '"Neuroverse Enterprise" <no-reply@neuroverse.co.in>',
    to: email,
    subject: `🎉 Account Verified - Welcome Aboard, Dr. ${firstName} ${lastName}!`,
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
            <h1>🎉 Account Verified!</h1>
          </div>
          <div class="content">
            <h2>Congratulations, Dr. ${firstName} ${lastName}!</h2>
            <p>Great news! Your account has been successfully verified by our admin team. You now have full access to the Neuroverse Enterprise platform.</p>
            <center>
              <a href="https://neuroverse.co.in/doctor/login" class="button">Login Now</a>
            </center>
            <p>Start exploring our comprehensive laboratory management features and enhance your practice with cutting-edge technology.</p>
          </div>
          <div class="footer">
            <p>© ${new Date().getFullYear()} Neuroverse Enterprise. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `
      🎉 Account Verified!
      
      Congratulations, Dr. ${firstName} ${lastName}!
      
      Your account has been successfully verified. You now have full access to Neuroverse Enterprise.
      
      Login: https://neuroverse.co.in/doctor/login
      
      © ${new Date().getFullYear()} Neuroverse Enterprise
    `,
  };

  try {
    const info = await emailTransporter.sendMail(mailOptions);
    console.log('✅ Verification email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending verification email:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Send Password Reset Email
 */
const sendPasswordResetEmail = async (email, resetToken, doctorName) => {
  if (!emailTransporter) {
    return { success: false, error: 'Email service not available' };
  }

  const resetLink = `https://neuroverse.co.in/doctor/reset-password?token=${resetToken}`;

  const mailOptions = {
    from: '"Neuroverse Enterprise" <no-reply@neuroverse.co.in>',
    to: email,
    subject: 'Password Reset Request - Neuroverse Enterprise',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #dc3545 0%, #c82333 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border: 1px solid #ddd; }
          .button { display: inline-block; padding: 15px 40px; background: #dc3545; color: white; text-decoration: none; border-radius: 50px; margin: 20px 0; }
          .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔒 Password Reset Request</h1>
          </div>
          <div class="content">
            <h2>Hello, ${doctorName}!</h2>
            <p>We received a request to reset your password. Click the button below to create a new password:</p>
            <center>
              <a href="${resetLink}" class="button">Reset Password</a>
            </center>
            <div class="warning">
              <p><strong>⚠️ Important:</strong></p>
              <ul>
                <li>This link expires in 1 hour</li>
                <li>If you didn't request this, please ignore this email</li>
                <li>Never share your password with anyone</li>
              </ul>
            </div>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `
      Password Reset Request
      
      Hello, ${doctorName}!
      
      Click this link to reset your password:
      ${resetLink}
      
      This link expires in 1 hour.
      If you didn't request this, please ignore this email.
    `,
  };

  try {
    const info = await emailTransporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending password reset email:', error);
    return { success: false, error: error.message };
  }
};

// =============================================================================
// MAIN CONTROLLER FUNCTIONS
// =============================================================================

/**
 * @desc    Register a new doctor
 * @route   POST /api/doctors/register
 * @access  Public
 */
exports.registerDoctor = async (req, res) => {
  let uploadedFiles = [];
  
  try {
    console.log('📝 Doctor registration started...');
    
    const {
      firstName,
      lastName,
      email,
      phone,
      dateOfBirth,
      gender,
      address,
      medicalLicenseNumber,
      specialization,
      yearsOfExperience,
      qualification,
      hospital,
      department,
      password,
    } = req.body;

    // Validate required fields
    if (!firstName || !lastName || !email || !password || !medicalLicenseNumber) {
      if (req.files) {
        Object.values(req.files).forEach(fileArray => {
          fileArray.forEach(file => {
            if (fs.existsSync(file.path)) {
              fs.unlinkSync(file.path);
            }
          });
        });
      }
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields',
      });
    }

    // Check if doctor already exists
    console.log('🔍 Checking for existing doctor...');
    const [existingDoctors] = await db.query(
      'SELECT id FROM doctors WHERE email = ? OR medical_license_number = ?',
      [email, medicalLicenseNumber]
    );

    if (existingDoctors.length > 0) {
      console.log('⚠️ Doctor already exists');
      
      // Delete uploaded files
      if (req.files) {
        Object.values(req.files).forEach(fileArray => {
          fileArray.forEach(file => {
            if (fs.existsSync(file.path)) {
              fs.unlinkSync(file.path);
              uploadedFiles.push(file.path);
            }
          });
        });
      }
      
      return res.status(400).json({
        success: false,
        message: 'A doctor with this email or license number already exists',
      });
    }

    // Hash password
    console.log('🔐 Hashing password...');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Get file paths
    let profilePic = null;
    let licenseDoc = null;
    let degreeDoc = null;
    let idDoc = null;

    if (req.files) {
      console.log('📎 Processing uploaded files...');
      if (req.files.profilePicture) {
        profilePic = req.files.profilePicture[0].path;
        uploadedFiles.push(profilePic);
        console.log('✅ Profile picture uploaded');
      }
      if (req.files.licenseDocument) {
        licenseDoc = req.files.licenseDocument[0].path;
        uploadedFiles.push(licenseDoc);
        console.log('✅ License document uploaded');
      }
      if (req.files.degreeDocument) {
        degreeDoc = req.files.degreeDocument[0].path;
        uploadedFiles.push(degreeDoc);
        console.log('✅ Degree document uploaded');
      }
      if (req.files.idDocument) {
        idDoc = req.files.idDocument[0].path;
        uploadedFiles.push(idDoc);
        console.log('✅ ID document uploaded');
      }
    }

    // Insert doctor into database
    console.log('💾 Saving doctor to database...');
    const [result] = await db.query(
      `INSERT INTO doctors (
        first_name, last_name, email, phone, date_of_birth, gender, address,
        medical_license_number, specialization, years_of_experience, qualification,
        hospital, department, password, role, status,
        profile_picture, license_document, degree_document, id_document,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        firstName, lastName, email, phone, dateOfBirth, gender, address,
        medicalLicenseNumber, specialization, yearsOfExperience, qualification,
        hospital, department, hashedPassword, 'doctor', 'pending',
        profilePic, licenseDoc, degreeDoc, idDoc
      ]
    );

    const doctorId = result.insertId;
    console.log(`✅ Doctor saved with ID: ${doctorId}`);

    // Send welcome email
    console.log('📧 Sending welcome email...');
    const emailResult = await sendWelcomeEmail({
      email,
      firstName,
      lastName,
      medicalLicenseNumber,
      specialization,
      hospital,
    });

    if (emailResult.success) {
      console.log('✅ Welcome email sent successfully');
    } else {
      console.error('❌ Failed to send welcome email:', emailResult.error);
    }

    // Prepare success response
    const responseData = {
      success: true,
      message: 'Registration successful! A confirmation email has been sent to your email address. Your account will be verified within 24-48 hours.',
      data: {
        id: doctorId,
        fullName: `Dr. ${firstName} ${lastName}`,
        email,
        role: 'doctor',
        status: 'pending',
        emailSent: emailResult.success,
        registrationDate: new Date().toISOString(),
      },
    };

    if (!emailResult.success) {
      responseData.warning = 'Registration successful but email notification could not be sent. Please contact support if you don\'t receive a confirmation email.';
    }

    console.log('🎉 Doctor registration completed successfully!');
    
    return res.status(201).json(responseData);

  } catch (error) {
    console.error('❌ Doctor registration error:', error);
    
    // Delete uploaded files on error
    if (uploadedFiles.length > 0) {
      console.log('🗑️ Cleaning up uploaded files due to error...');
      uploadedFiles.forEach(filePath => {
        try {
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`✅ Deleted: ${filePath}`);
          }
        } catch (deleteError) {
          console.error(`❌ Failed to delete file ${filePath}:`, deleteError);
        }
      });
    }
    
    return res.status(500).json({
      success: false,
      message: 'Registration failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

/**
 * @desc    Login doctor
 * @route   POST /api/doctors/login
 * @access  Public
 */
exports.loginDoctor = async (req, res) => {
  try {
    console.log('🔐 Doctor login attempt...');
    
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    // Find doctor by email
    console.log(`🔍 Looking up doctor: ${email}`);
    const [doctors] = await db.query(
      'SELECT * FROM doctors WHERE email = ?',
      [email]
    );

    if (doctors.length === 0) {
      console.log('⚠️ Doctor not found');
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const doctor = doctors[0];

    // Check if account is locked
    if (doctor.lock_until && new Date(doctor.lock_until) > new Date()) {
      const unlockTime = new Date(doctor.lock_until).toLocaleString('en-IN');
      console.log('🔒 Account is locked until:', unlockTime);
      return res.status(423).json({
        success: false,
        message: `Account is temporarily locked due to multiple failed login attempts. Please try again after ${unlockTime}.`,
      });
    }

    // Verify password
    console.log('🔑 Verifying password...');
    const isPasswordMatch = await bcrypt.compare(password, doctor.password);

    if (!isPasswordMatch) {
      console.log('❌ Invalid password');
      
      // Increment login attempts
      const newAttempts = doctor.login_attempts + 1;
      const maxAttempts = 5;

      if (newAttempts >= maxAttempts) {
        const lockTime = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours
        await db.query(
          'UPDATE doctors SET login_attempts = ?, lock_until = ? WHERE id = ?',
          [newAttempts, lockTime, doctor.id]
        );
        console.log('🔒 Account locked due to too many failed attempts');
        return res.status(401).json({
          success: false,
          message: 'Too many failed login attempts. Your account has been locked for 2 hours.',
        });
      } else {
        await db.query(
          'UPDATE doctors SET login_attempts = ? WHERE id = ?',
          [newAttempts, doctor.id]
        );
        return res.status(401).json({
          success: false,
          message: `Invalid email or password. ${maxAttempts - newAttempts} attempts remaining.`,
        });
      }
    }

    // Reset login attempts and update last_login
    console.log('✅ Login successful, updating login info...');
    await db.query(
      'UPDATE doctors SET login_attempts = 0, lock_until = NULL, last_login = NOW(), last_active = NOW() WHERE id = ?',
      [doctor.id]
    );

    // Generate JWT token
    const token = generateToken(doctor.id, 'doctor');

    console.log(`🎉 Doctor logged in successfully: ${doctor.first_name} ${doctor.last_name}`);

    return res.json({
      success: true,
      message: 'Login successful',
      data: {
        id: doctor.id,
        fullName: `Dr. ${doctor.first_name} ${doctor.last_name}`,
        firstName: doctor.first_name,
        lastName: doctor.last_name,
        email: doctor.email,
        phone: doctor.phone,
        role: 'doctor',
        specialization: doctor.specialization,
        hospital: doctor.hospital,
        department: doctor.department,
        status: doctor.status,
        isVerified: doctor.is_verified === 1,
        profilePicture: doctor.profile_picture,
        token,
      },
    });

  } catch (error) {
    console.error('❌ Doctor login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Login failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

/**
 * @desc    Get doctor profile
 * @route   GET /api/doctors/profile
 * @access  Private (Doctor)
 */
exports.getDoctorProfile = async (req, res) => {
  try {
    console.log(`📋 Fetching profile for doctor ID: ${req.user.id}`);
    
    const [doctors] = await db.query(
      `SELECT 
        id, first_name, last_name, email, phone, date_of_birth, gender, address, 
        medical_license_number, specialization, years_of_experience, qualification, 
        hospital, department, status, is_verified, total_patients, total_tests, 
        email_notifications, sms_notifications, profile_picture, license_document, 
        degree_document, id_document, created_at, last_login, last_active 
      FROM doctors 
      WHERE id = ?`,
      [req.user.id]
    );

    if (doctors.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found',
      });
    }

    const doctor = doctors[0];
    
    console.log('✅ Profile fetched successfully');
    
    return res.json({
      success: true,
      data: {
        ...doctor,
        fullName: `Dr. ${doctor.first_name} ${doctor.last_name}`,
        isVerified: doctor.is_verified === 1,
      },
    });

  } catch (error) {
    console.error('❌ Get profile error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

/**
 * @desc    Update doctor profile
 * @route   PUT /api/doctors/profile
 * @access  Private (Doctor)
 */
exports.updateDoctorProfile = async (req, res) => {
  try {
    console.log(`✏️ Updating profile for doctor ID: ${req.user.id}`);
    
    const { phone, address, hospital, department, emailNotifications, smsNotifications } = req.body;

    await db.query(
      `UPDATE doctors 
       SET phone = ?, address = ?, hospital = ?, department = ?, 
           email_notifications = ?, sms_notifications = ?, last_active = NOW() 
       WHERE id = ?`,
      [phone, address, hospital, department, emailNotifications, smsNotifications, req.user.id]
    );

    console.log('✅ Profile updated successfully');

    return res.json({
      success: true,
      message: 'Profile updated successfully',
    });

  } catch (error) {
    console.error('❌ Update profile error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

/**
 * @desc    Change password
 * @route   PUT /api/doctors/change-password
 * @access  Private (Doctor)
 */
exports.changePassword = async (req, res) => {
  try {
    console.log(`🔑 Password change request for doctor ID: ${req.user.id}`);
    
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both current and new password',
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long',
      });
    }

    // Get current password
    const [doctors] = await db.query(
      'SELECT password, email, first_name, last_name FROM doctors WHERE id = ?',
      [req.user.id]
    );
    
    if (doctors.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    const doctor = doctors[0];

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, doctor.password);
    if (!isMatch) {
      console.log('❌ Current password is incorrect');
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    await db.query(
      'UPDATE doctors SET password = ?, last_active = NOW() WHERE id = ?',
      [hashedPassword, req.user.id]
    );

    console.log('✅ Password changed successfully');

    return res.json({
      success: true,
      message: 'Password changed successfully',
    });

  } catch (error) {
    console.error('❌ Change password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to change password',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

/**
 * @desc    Get doctor statistics
 * @route   GET /api/doctors/stats
 * @access  Private (Doctor)
 */
exports.getDoctorStats = async (req, res) => {
  try {
    console.log(`📊 Fetching stats for doctor ID: ${req.user.id}`);
    
    const [doctors] = await db.query(
      `SELECT 
        total_patients, total_tests, status, is_verified,
        created_at, last_login, last_active
      FROM doctors 
      WHERE id = ?`,
      [req.user.id]
    );

    if (doctors.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    const doctor = doctors[0];

    const stats = {
      totalPatients: doctor.total_patients || 0,
      totalTests: doctor.total_tests || 0,
      accountStatus: doctor.status,
      isVerified: doctor.is_verified === 1,
      memberSince: doctor.created_at,
      lastLogin: doctor.last_login,
      lastActive: doctor.last_active,
    };

    console.log('✅ Stats fetched successfully');

    return res.json({
      success: true,
      data: stats,
    });

  } catch (error) {
    console.error('❌ Get stats error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to get statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

/**
 * @desc    Download document
 * @route   GET /api/doctors/documents/:type
 * @access  Private (Doctor)
 */
exports.downloadDocument = async (req, res) => {
  try {
    const { type } = req.params;
    
    console.log(`📥 Download request for ${type} document by doctor ID: ${req.user.id}`);
    
    const allowedTypes = ['license', 'degree', 'id', 'profile'];
    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document type. Allowed types: license, degree, id, profile',
      });
    }

    const columnName = type === 'profile' ? 'profile_picture' : `${type}_document`;

    const [doctors] = await db.query(
      `SELECT ${columnName} FROM doctors WHERE id = ?`,
      [req.user.id]
    );

    if (doctors.length === 0 || !doctors[0][columnName]) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      });
    }

    const filePath = doctors[0][columnName];
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'File not found on server',
      });
    }

    console.log('✅ Sending file:', filePath);
    return res.download(filePath);

  } catch (error) {
    console.error('❌ Download document error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to download document',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

/**
 * @desc    Verify doctor account (Admin only)
 * @route   PUT /api/doctors/verify/:id
 * @access  Private (Admin)
 */
exports.verifyDoctorAccount = async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log(`✅ Verifying doctor account ID: ${id}`);

    // Get doctor details
    const [doctors] = await db.query(
      'SELECT email, first_name, last_name FROM doctors WHERE id = ?',
      [id]
    );

    if (doctors.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    const doctor = doctors[0];

    // Update status
    await db.query(
      'UPDATE doctors SET status = ?, is_verified = 1 WHERE id = ?',
      ['active', id]
    );

    // Send verification email
    const emailResult = await sendAccountVerificationEmail({
      email: doctor.email,
      firstName: doctor.first_name,
      lastName: doctor.last_name,
    });

    console.log('✅ Doctor account verified');

    return res.json({
      success: true,
      message: 'Doctor account verified successfully',
      emailSent: emailResult.success,
    });

  } catch (error) {
    console.error('❌ Verify account error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to verify account',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

/**
 * @desc    Update last active timestamp
 * @route   PUT /api/doctors/update-activity
 * @access  Private (Doctor)
 */
exports.updateActivity = async (req, res) => {
  try {
    await db.query(
      'UPDATE doctors SET last_active = NOW() WHERE id = ?',
      [req.user.id]
    );

    return res.json({
      success: true,
      message: 'Activity updated',
    });

  } catch (error) {
    console.error('❌ Update activity error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update activity',
    });
  }
};

// Export email functions for use in other controllers if needed
module.exports.emailFunctions = {
  sendWelcomeEmail,
  sendAccountVerificationEmail,
  sendPasswordResetEmail,
};
