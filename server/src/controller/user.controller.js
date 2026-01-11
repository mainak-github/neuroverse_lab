const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const db = require('../../config/database.config');
const { generateToken } = require('../utils/generateToken');

// =============================================================================
// EMAIL CONFIGURATION & TRANSPORTER
// =============================================================================

// Create email transporter for cPanel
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
 * Generate Welcome Email HTML Template for Users
 */
const generateUserWelcomeEmailHTML = (userData) => {
  const { firstName, lastName, email } = userData;
  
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
          <div class="header-icon">👋</div>
          <h1>Welcome to Neuroverse!</h1>
        </div>
        
        <!-- Main Content -->
        <div class="content">
          <h2>Hello ${firstName} ${lastName}!</h2>
          
          <p>Thank you for registering with <strong>Neuroverse Laboratory Management System</strong>. We're excited to have you as part of our community!</p>
          
          <!-- Account Details -->
          <div class="info-box">
            <h3>📋 Your Account Details</h3>
            <p><strong>Name:</strong> ${firstName} ${lastName}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Account Type:</strong> Patient/User</p>
            <p><strong>Registration Date:</strong> ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}</p>
            <p><strong>Status:</strong> <span style="color: #52c41a; font-weight: bold;">Active</span></p>
          </div>
          
          <!-- Platform Features -->
          <div class="features-section">
            <h3>🌟 What You Can Do</h3>
            <ul class="features-list">
              <li><strong>Book Lab Tests:</strong> Schedule and book laboratory tests online</li>
              <li><strong>View Reports:</strong> Access your test reports digitally</li>
              <li><strong>Track History:</strong> View your complete medical history</li>
              <li><strong>Manage Appointments:</strong> Book and manage your appointments</li>
              <li><strong>Secure Records:</strong> All your data is encrypted and secure</li>
              <li><strong>24/7 Access:</strong> Access your records anytime, anywhere</li>
            </ul>
          </div>
          
          <!-- CTA Button -->
          <div class="button-container">
            <a href="https://neuroverse.co.in/user/login" class="button">Login to Your Account</a>
          </div>
          
          <div class="divider"></div>
          
          <!-- Getting Started -->
          <div class="info-box">
            <h3>🚀 Getting Started</h3>
            <p>1. Log in to your account using your email and password</p>
            <p>2. Complete your profile with additional details</p>
            <p>3. Browse available laboratory tests and services</p>
            <p>4. Book your first test or appointment</p>
          </div>
          
          <!-- Support Section -->
          <div class="support-section">
            <strong>💡 Need Help?</strong>
            <p>Our support team is here to assist you:</p>
            <p>📧 Email: <a href="mailto:support@neuroverse.co.in" style="color: #667eea;">support@neuroverse.co.in</a></p>
            <p>📞 Phone: +91 XXXX-XXXXXX (Mon-Sat, 9 AM - 7 PM IST)</p>
          </div>
          
          <p style="margin-top: 30px; color: #777; font-size: 14px;">
            <strong>Note:</strong> This is an automated message from Neuroverse. Please do not reply directly to this email.
          </p>
        </div>
        
        <!-- Footer -->
        <div class="footer">
          <strong>Neuroverse Enterprise</strong>
          <p>Laboratory Management System</p>
          <p>Your Health, Our Priority</p>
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
const generateUserWelcomeEmailText = (userData) => {
  const { firstName, lastName, email } = userData;
  
  return `
Welcome to Neuroverse!

Hello ${firstName} ${lastName}!

Thank you for registering with Neuroverse Laboratory Management System.

═══════════════════════════════════════════
YOUR ACCOUNT DETAILS
═══════════════════════════════════════════
Name: ${firstName} ${lastName}
Email: ${email}
Account Type: Patient/User
Registration Date: ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}
Status: Active

═══════════════════════════════════════════
WHAT YOU CAN DO
═══════════════════════════════════════════
✓ Book Lab Tests - Schedule tests online
✓ View Reports - Access test reports digitally
✓ Track History - View complete medical history
✓ Manage Appointments - Book and manage appointments
✓ Secure Records - Encrypted and secure data
✓ 24/7 Access - Access records anytime, anywhere

═══════════════════════════════════════════
GETTING STARTED
═══════════════════════════════════════════
1. Log in using your email and password
2. Complete your profile
3. Browse available tests and services
4. Book your first test

Login: https://neuroverse.co.in/user/login

═══════════════════════════════════════════
NEED HELP?
═══════════════════════════════════════════
Email: support@neuroverse.co.in
Phone: +91 XXXX-XXXXXX (Mon-Sat, 9 AM - 7 PM IST)

© ${new Date().getFullYear()} Neuroverse Enterprise. All rights reserved.
Website: https://neuroverse.co.in
  `.trim();
};

// =============================================================================
// EMAIL SENDING FUNCTION
// =============================================================================

/**
 * Send Welcome Email to User
 */
const sendUserWelcomeEmail = async (userData) => {
  if (!emailTransporter) {
    console.error('❌ Email transporter not initialized');
    return { success: false, error: 'Email service not available' };
  }

  const { email, firstName, lastName } = userData;

  const mailOptions = {
    from: '"Neuroverse Platform" <no-reply@neuroverse.co.in>',
    to: email,
    subject: `Welcome to Neuroverse - Registration Successful, ${firstName}!`,
    html: generateUserWelcomeEmailHTML(userData),
    text: generateUserWelcomeEmailText(userData),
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

// =============================================================================
// CONTROLLER FUNCTIONS
// =============================================================================

/**
 * @desc    Register a new user
 * @route   POST /api/users/register
 * @access  Public
 */
exports.registerUser = async (req, res) => {
  try {
    console.log('📝 User registration started...');
    
    const { 
      firstName, 
      lastName, 
      email, 
      phone, 
      dateOfBirth, 
      gender, 
      address,
      password 
    } = req.body;

    // Validate required fields
    if (!firstName || !lastName || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields',
      });
    }

    // Check if user already exists
    console.log('🔍 Checking for existing user...');
    const [existingUsers] = await db.query(
      'SELECT id FROM users WHERE email = ?', 
      [email]
    );

    if (existingUsers.length > 0) {
      console.log('⚠️ User already exists');
      return res.status(400).json({
        success: false,
        message: 'A user with this email already exists',
      });
    }

    // Hash password
    console.log('🔐 Hashing password...');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Insert user into database
    console.log('💾 Saving user to database...');
    const [result] = await db.query(
      `INSERT INTO users (
        first_name, last_name, email, phone, date_of_birth, gender, address, 
        password, role, is_active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())`,
      [firstName, lastName, email, phone, dateOfBirth, gender, address || '', hashedPassword, 'user']
    );

    const userId = result.insertId;
    console.log(`✅ User saved with ID: ${userId}`);

    // Send welcome email
    console.log('📧 Sending welcome email...');
    const emailResult = await sendUserWelcomeEmail({
      email,
      firstName,
      lastName,
    });

    if (emailResult.success) {
      console.log('✅ Welcome email sent successfully');
    } else {
      console.error('❌ Failed to send welcome email:', emailResult.error);
    }

    // Generate token
    const token = generateToken(userId, 'user');

    const responseData = {
      success: true,
      message: 'Registration successful! A welcome email has been sent to your email address.',
      data: {
        id: userId,
        fullName: `${firstName} ${lastName}`,
        email,
        role: 'user',
        token,
        emailSent: emailResult.success,
      },
    };

    if (!emailResult.success) {
      responseData.warning = 'Registration successful but email notification could not be sent. Please contact support if you don\'t receive a welcome email.';
    }

    console.log('🎉 User registration completed successfully!');
    
    return res.status(201).json(responseData);

  } catch (error) {
    console.error('❌ User registration error:', error);
    return res.status(500).json({
      success: false,
      message: 'Registration failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

/**
 * @desc    Login user
 * @route   POST /api/users/login
 * @access  Public
 */
exports.loginUser = async (req, res) => {
  try {
    console.log('🔐 User login attempt...');
    
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    // Find user
    console.log(`🔍 Looking up user: ${email}`);
    const [users] = await db.query(
      'SELECT * FROM users WHERE email = ?', 
      [email]
    );

    if (users.length === 0) {
      console.log('⚠️ User not found');
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const user = users[0];

    // Check if account is active
    if (!user.is_active) {
      console.log('🔒 Account is inactive');
      return res.status(403).json({
        success: false,
        message: 'Your account is inactive. Please contact support.',
      });
    }

    // Check password
    console.log('🔑 Verifying password...');
    const isPasswordMatch = await bcrypt.compare(password, user.password);

    if (!isPasswordMatch) {
      console.log('❌ Invalid password');
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Update last login
    console.log('✅ Login successful, updating last login...');
    await db.query(
      'UPDATE users SET last_login = NOW() WHERE id = ?', 
      [user.id]
    );

    // Generate token with 'user' role
    const token = generateToken(user.id, 'user');

    console.log(`🎉 User logged in successfully: ${user.first_name} ${user.last_name}`);

    return res.json({
      success: true,
      message: 'Login successful',
      data: {
        id: user.id,
        fullName: `${user.first_name} ${user.last_name}`,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        phone: user.phone,
        role: 'user',
        token,
      },
    });

  } catch (error) {
    console.error('❌ User login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Login failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

/**
 * @desc    Get user profile
 * @route   GET /api/users/profile
 * @access  Private (User)
 */
exports.getUserProfile = async (req, res) => {
  try {
    console.log(`📋 Fetching profile for user ID: ${req.user.id}`);
    
    const [users] = await db.query(
      `SELECT id, first_name, last_name, email, phone, date_of_birth, gender, 
       address, is_active, created_at, last_login 
       FROM users WHERE id = ?`,
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found',
      });
    }

    const user = users[0];
    
    console.log('✅ Profile fetched successfully');

    return res.json({
      success: true,
      data: {
        ...user,
        fullName: `${user.first_name} ${user.last_name}`,
      },
    });

  } catch (error) {
    console.error('❌ Get profile error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to get profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

/**
 * @desc    Update user profile
 * @route   PUT /api/users/profile
 * @access  Private (User)
 */
exports.updateUserProfile = async (req, res) => {
  try {
    console.log(`✏️ Updating profile for user ID: ${req.user.id}`);
    
    const { phone, address } = req.body;

    await db.query(
      'UPDATE users SET phone = ?, address = ? WHERE id = ?',
      [phone, address, req.user.id]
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
 * @route   PUT /api/users/change-password
 * @access  Private (User)
 */
exports.changePassword = async (req, res) => {
  try {
    console.log(`🔑 Password change request for user ID: ${req.user.id}`);
    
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

    const [users] = await db.query(
      'SELECT password FROM users WHERE id = ?', 
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, users[0].password);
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
      'UPDATE users SET password = ? WHERE id = ?', 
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

// Export email functions for use in other controllers if needed
module.exports.emailFunctions = {
  sendUserWelcomeEmail,
};
