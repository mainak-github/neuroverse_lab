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
 * Generate Welcome Email HTML Template for Hospital Doctor
 */
const generateDoctorWelcomeEmailHTML = (doctorData, hospitalName) => {
  const { name, email, specialization, consultationFee } = doctorData;
  
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Welcome to ${hospitalName}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          background-color: #f4f4f4;
        }
        .email-wrapper { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
        .header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 40px 30px;
          text-align: center;
        }
        .header-icon { font-size: 60px; margin-bottom: 15px; }
        .header h1 { font-size: 28px; font-weight: 600; margin: 0; }
        .content { padding: 40px 30px; background-color: #ffffff; }
        .content h2 { color: #333; font-size: 24px; margin-bottom: 20px; }
        .content p { color: #555; margin-bottom: 15px; font-size: 16px; }
        .info-box {
          background-color: #f8f9fa;
          border-left: 4px solid #667eea;
          padding: 20px;
          margin: 25px 0;
          border-radius: 4px;
        }
        .info-box h3 { color: #667eea; font-size: 18px; margin-bottom: 15px; }
        .info-box p { margin-bottom: 8px; color: #333; }
        .info-box strong { color: #667eea; margin-right: 8px; }
        .button-container { text-align: center; margin: 35px 0; }
        .button {
          display: inline-block;
          padding: 15px 40px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          text-decoration: none;
          border-radius: 50px;
          font-weight: 600;
          font-size: 16px;
        }
        .footer {
          background-color: #2c3e50;
          color: #ecf0f1;
          padding: 30px;
          text-align: center;
        }
        .footer p { color: #bdc3c7; margin: 5px 0; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="email-wrapper">
        <div class="header">
          <div class="header-icon">👨‍⚕️</div>
          <h1>Welcome to ${hospitalName}!</h1>
        </div>
        
        <div class="content">
          <h2>Dear Dr. ${name},</h2>
          
          <p>Congratulations! You have been successfully registered at <strong>${hospitalName}</strong> on Neuroverse Enterprise Platform.</p>
          
          <div class="info-box">
            <h3>📋 Your Registration Details</h3>
            <p><strong>Name:</strong> Dr. ${name}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Specialization:</strong> ${specialization || 'Not specified'}</p>
            <p><strong>Consultation Fee:</strong> ₹${consultationFee || '0'}</p>
            <p><strong>Hospital:</strong> ${hospitalName}</p>
            <p><strong>Account Status:</strong> <span style="color: #52c41a; font-weight: bold;">Approved</span></p>
            <p><strong>Registration Date:</strong> ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}</p>
          </div>
          
          <div class="button-container">
            <a href="https://neuroverse.co.in/doctor/login" class="button">Access Dashboard</a>
          </div>
          
          <p style="color: #777; font-size: 14px;">
            <strong>Note:</strong> This is an automated email from ${hospitalName}. For support, contact hospital administration.
          </p>
        </div>
        
        <div class="footer">
          <strong>${hospitalName}</strong>
          <p>Powered by Neuroverse Enterprise</p>
          <p>© ${new Date().getFullYear()} Neuroverse. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

/**
 * Send Welcome Email to Doctor
 */
const sendDoctorWelcomeEmail = async (doctorData, hospitalName) => {
  if (!emailTransporter) {
    console.error('❌ Email transporter not initialized');
    return { success: false, error: 'Email service not available' };
  }

  const { email, name } = doctorData;

  const mailOptions = {
    from: `"${hospitalName}" <no-reply@neuroverse.co.in>`,
    to: email,
    subject: `Welcome to ${hospitalName} - Registration Successful, Dr. ${name}`,
    html: generateDoctorWelcomeEmailHTML(doctorData, hospitalName),
    headers: {
      'X-Priority': '1',
      'X-MSMail-Priority': 'High',
      'Importance': 'high',
    },
  };

  try {
    const info = await emailTransporter.sendMail(mailOptions);
    console.log('✅ Welcome email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending welcome email:', error);
    return { success: false, error: error.message };
  }
};

// =============================================================================
// MAIN CONTROLLER FUNCTIONS
// =============================================================================

/**
 * @desc    Register a new doctor (Hospital Admin)
 * @route   POST /api/nueroverse/hospital/doctor-management/doctors
 * @access  Private (Hospital)
 */
exports.registerDoctor = async (req, res) => {
  let uploadedFiles = [];
  
  try {
    console.log('📝 Hospital doctor registration started...');
    
    const hospitalId = req.user.id;

    const {
      name,
      email,
      phone,
      password,
      specialization,
      qualification,
      experience_years,
      consultation_fee,
      gender,
      date_of_birth,
      address,
      city,
      state,
      pincode,
      bio,
      languages,
      services,
      available_days,
      available_time_start,
      available_time_end,
      status, // ✅ This will be ignored for hospital registration
      is_available_online,
      is_available_offline,
      medical_license_number,
      hospital,
      department,
    } = req.body;

    // Validate required fields
    if (!name || !email || !phone || !specialization) {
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
        message: 'Name, email, phone, and specialization are required',
      });
    }

    // ✅ Split name into first_name and last_name
    const nameParts = name.trim().split(' ');
    const first_name = nameParts[0];
    const last_name = nameParts.slice(1).join(' ') || first_name;

    // ✅ Generate medical license number if not provided
    const generatedLicense = medical_license_number || `MED${Date.now()}${Math.floor(Math.random() * 1000)}`;

    // ✅ FORMAT DATE PROPERLY
    let formattedDOB = null;
    if (date_of_birth) {
      try {
        const dateObj = new Date(date_of_birth);
        formattedDOB = dateObj.toISOString().split('T')[0];
      } catch (error) {
        console.error('❌ Invalid date format:', error);
        formattedDOB = null;
      }
    }

    // Check if email already exists
    console.log('🔍 Checking for existing email...');
    const [existingEmail] = await db.query(
      'SELECT id FROM doctors WHERE email = ?',
      [email]
    );

    if (existingEmail.length > 0) {
      console.log('⚠️ Email already exists');
      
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
        message: 'Email already registered',
      });
    }

    // Check if phone already exists
    const [existingPhone] = await db.query(
      'SELECT id FROM doctors WHERE phone = ?',
      [phone]
    );

    if (existingPhone.length > 0) {
      console.log('⚠️ Phone already exists');
      return res.status(400).json({
        success: false,
        message: 'Phone number already registered',
      });
    }

    // Check if medical license already exists
    const [existingLicense] = await db.query(
      'SELECT id FROM doctors WHERE medical_license_number = ?',
      [generatedLicense]
    );

    if (existingLicense.length > 0) {
      console.log('⚠️ Medical license already exists');
      return res.status(400).json({
        success: false,
        message: 'Medical license number already registered',
      });
    }

    // Hash password if provided
    let hashedPassword = null;
    if (password) {
      console.log('🔐 Hashing password...');
      const salt = await bcrypt.genSalt(10);
      hashedPassword = await bcrypt.hash(password, salt);
    }

    // Get file paths if uploaded
    let profilePic = null;
    if (req.files && req.files.profilePicture) {
      profilePic = req.files.profilePicture[0].path;
      uploadedFiles.push(profilePic);
      console.log('✅ Profile picture uploaded');
    }

    // ✅ Get hospital name for the doctor record AND email
    const [hospitals] = await db.query(
      'SELECT name FROM hospitals WHERE id = ?',
      [hospitalId]
    );
    const hospitalName = hospitals[0]?.name || 'Your Hospital';

    // ✅ Use provided hospital name OR get from database
    const doctorHospital = hospital || hospitalName;

    // ✅ ALWAYS SET STATUS TO PENDING FOR NEW REGISTRATIONS
    const doctorStatus = 'pending'; // Admin must approve

    // Insert doctor into database
    console.log('💾 Saving doctor to database...');
    const [result] = await db.query(
      `INSERT INTO doctors (
        hospital_id, first_name, last_name, email, phone, password, 
        medical_license_number, specialization, qualification, years_of_experience, 
        consultation_fee, gender, date_of_birth, address, city, state, pincode, 
        bio, languages, services, available_days, available_time_start, 
        available_time_end, status, is_available_online, is_available_offline, 
        profile_picture, hospital, department, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        hospitalId, 
        first_name, 
        last_name, 
        email, 
        phone, 
        hashedPassword, 
        generatedLicense, 
        specialization, 
        qualification, 
        experience_years || 0, 
        consultation_fee || 0, 
        gender, 
        formattedDOB, 
        address, 
        city, 
        state, 
        pincode, 
        bio, 
        languages, 
        services, 
        available_days, 
        available_time_start, 
        available_time_end, 
        doctorStatus, // ✅ ALWAYS 'pending'
        is_available_online !== false, 
        is_available_offline !== false, 
        profilePic,
        doctorHospital,
        department || null
      ]
    );

    const doctorId = result.insertId;
    console.log(`✅ Doctor saved with ID: ${doctorId}`);

    // Send welcome email
    console.log('📧 Sending welcome email...');
    const emailResult = await sendDoctorWelcomeEmail(
      { 
        name, 
        email, 
        specialization, 
        consultationFee: consultation_fee 
      },
      hospitalName
    );

    if (emailResult.success) {
      console.log('✅ Welcome email sent successfully');
    } else {
      console.error('❌ Failed to send welcome email:', emailResult.error);
    }

    console.log('🎉 Doctor registration completed successfully!');
    
    return res.status(201).json({
      success: true,
      message: 'Doctor registered successfully! Your registration is pending admin approval.',
      data: {
        id: doctorId,
        name: `${first_name} ${last_name}`,
        email,
        specialization,
        hospital: doctorHospital,
        medical_license_number: generatedLicense,
        status: doctorStatus, // ✅ Returns 'pending'
        emailSent: emailResult.success,
      },
      warning: !emailResult.success ? 'Registration successful but email notification could not be sent.' : undefined,
    });

  } catch (error) {
    console.error('❌ Doctor registration error:', error);
    
    // Cleanup uploaded files on error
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
 * @desc    Get all doctors for hospital
 * @route   GET /api/nueroverse/hospital/doctor-management/doctors
 * @access  Private (Hospital)
 */
exports.getAllHospitalDoctors = async (req, res) => {
  try {
    console.log('📋 Fetching all doctors for hospital...');
    
    const hospitalId = req.user.id;
    const { status } = req.query;

    let query = `
      SELECT 
        id, hospital_id, 
        CONCAT(first_name, ' ', last_name) as name,
        first_name, last_name, email, phone, 
        medical_license_number, specialization, qualification, years_of_experience, 
        consultation_fee, gender, date_of_birth, address, 
        city, state, pincode, bio, languages, services,
        available_days, available_time_start, available_time_end,
        status, is_available_online, is_available_offline,
        profile_picture, hospital, department, created_at
      FROM doctors 
      WHERE hospital_id = ?
    `;
    
    const params = [hospitalId];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC';

    const [doctors] = await db.query(query, params);

    console.log(`✅ Found ${doctors.length} doctors`);

    return res.json({
      success: true,
      count: doctors.length,
      data: doctors,
    });

  } catch (error) {
    console.error('❌ Get hospital doctors error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch doctors',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};


/**
 * @desc    Get doctor by ID
 * @route   GET /api/nueroverse/hospital/doctor-management/doctors/:id
 * @access  Private (Hospital)
 */
exports.getHospitalDoctorById = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const doctorId = req.params.id;

    console.log(`🔍 Fetching doctor ID: ${doctorId}`);

    const [doctors] = await db.query(
      `SELECT 
        id, hospital_id, 
        CONCAT(first_name, ' ', last_name) as name,
        first_name, last_name, email, phone, 
        medical_license_number, specialization, qualification, years_of_experience, 
        consultation_fee, gender, date_of_birth, address, 
        city, state, pincode, bio, languages, services,
        available_days, available_time_start, available_time_end,
        status, is_available_online, is_available_offline,
        profile_picture, hospital, department, created_at
       FROM doctors 
       WHERE id = ? AND hospital_id = ?`,
      [doctorId, hospitalId]
    );

    if (doctors.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found or access denied',
      });
    }

    console.log('✅ Doctor details fetched successfully');

    return res.json({
      success: true,
      data: doctors[0],
    });

  } catch (error) {
    console.error('❌ Get doctor error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch doctor details',
    });
  }
};


/**
 * @desc    Update doctor
 * @route   PUT /api/nueroverse/hospital/doctor-management/doctors/:id
 * @access  Private (Hospital)
 */
exports.updateDoctor = async (req, res) => {
  try {
    console.log('✏️ Updating doctor...');
    
    const hospitalId = req.user.id;
    const doctorId = req.params.id;

    // Verify doctor belongs to hospital
    const [existing] = await db.query(
      'SELECT id FROM doctors WHERE id = ? AND hospital_id = ?',
      [doctorId, hospitalId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found or access denied',
      });
    }

    const {
      name, email, phone, specialization, qualification,
      experience_years, consultation_fee, gender, date_of_birth,
      address, city, state, pincode, bio, languages, services,
      available_days, available_time_start, available_time_end,
      status, is_available_online, is_available_offline
    } = req.body;

    // Split name into first_name and last_name
    const nameParts = name.trim().split(' ');
    const first_name = nameParts[0];
    const last_name = nameParts.slice(1).join(' ') || first_name;

    // FORMAT DATE PROPERLY
    let formattedDOB = null;
    if (date_of_birth) {
      try {
        const dateObj = new Date(date_of_birth);
        formattedDOB = dateObj.toISOString().split('T')[0];
      } catch (error) {
        console.error('❌ Invalid date format:', error);
        formattedDOB = null;
      }
    }

    // Check email uniqueness
    if (email) {
      const [emailCheck] = await db.query(
        'SELECT id FROM doctors WHERE email = ? AND id != ?',
        [email, doctorId]
      );

      if (emailCheck.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Email already in use by another doctor',
        });
      }
    }

    // Check phone uniqueness
    if (phone) {
      const [phoneCheck] = await db.query(
        'SELECT id FROM doctors WHERE phone = ? AND id != ?',
        [phone, doctorId]
      );

      if (phoneCheck.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Phone number already in use by another doctor',
        });
      }
    }

    await db.query(
      `UPDATE doctors SET
       first_name = ?, last_name = ?, email = ?, phone = ?, 
       specialization = ?, qualification = ?, years_of_experience = ?, 
       consultation_fee = ?, gender = ?, date_of_birth = ?,
       address = ?, city = ?, state = ?, pincode = ?, bio = ?, 
       languages = ?, services = ?, available_days = ?, 
       available_time_start = ?, available_time_end = ?,
       status = ?, is_available_online = ?, is_available_offline = ?
       WHERE id = ? AND hospital_id = ?`,
      [
        first_name, last_name, email, phone, 
        specialization, qualification, experience_years, 
        consultation_fee, gender, formattedDOB,
        address, city, state, pincode, bio, 
        languages, services, available_days, 
        available_time_start, available_time_end,
        status, is_available_online, is_available_offline,
        doctorId, hospitalId
      ]
    );

    console.log('✅ Doctor updated successfully');

    return res.json({
      success: true,
      message: 'Doctor updated successfully',
    });

  } catch (error) {
    console.error('❌ Update doctor error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update doctor',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

/**
 * @desc    Delete doctor
 * @route   DELETE /api/nueroverse/hospital/doctor-management/doctors/:id
 * @access  Private (Hospital)
 */
exports.deleteDoctor = async (req, res) => {
  try {
    console.log('🗑️ Deleting doctor...');
    
    const hospitalId = req.user.id;
    const doctorId = req.params.id;

    // Verify doctor belongs to hospital
    const [existing] = await db.query(
      'SELECT id, profile_picture FROM doctors WHERE id = ? AND hospital_id = ?',
      [doctorId, hospitalId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found or access denied',
      });
    }

    // Delete profile picture if exists
    const doctor = existing[0];
    if (doctor.profile_picture && fs.existsSync(doctor.profile_picture)) {
      try {
        fs.unlinkSync(doctor.profile_picture);
        console.log('✅ Profile picture deleted');
      } catch (err) {
        console.error('❌ Failed to delete profile picture:', err);
      }
    }

    // Delete doctor
    await db.query('DELETE FROM doctors WHERE id = ? AND hospital_id = ?', [doctorId, hospitalId]);

    console.log('✅ Doctor deleted successfully');

    return res.json({
      success: true,
      message: 'Doctor deleted successfully',
    });

  } catch (error) {
    console.error('❌ Delete doctor error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete doctor',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

/**
 * @desc    Approve doctor
 * @route   PUT /api/nueroverse/hospital/doctor-management/doctors/:id/approve
 * @access  Private (Hospital)
 */
exports.approveDoctor = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const doctorId = req.params.id;

    await db.query(
      'UPDATE doctors SET status = ? WHERE id = ? AND hospital_id = ?',
      ['approved', doctorId, hospitalId]
    );

    return res.json({
      success: true,
      message: 'Doctor approved successfully',
    });
  } catch (error) {
    console.error('❌ Approve doctor error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to approve doctor',
    });
  }
};

/**
 * @desc    Reject doctor
 * @route   PUT /api/nueroverse/hospital/doctor-management/doctors/:id/reject
 * @access  Private (Hospital)
 */
exports.rejectDoctor = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const doctorId = req.params.id;
    const { reason } = req.body;

    await db.query(
      'UPDATE doctors SET status = ? WHERE id = ? AND hospital_id = ?',
      ['rejected', doctorId, hospitalId]
    );

    return res.json({
      success: true,
      message: 'Doctor rejected',
    });
  } catch (error) {
    console.error('❌ Reject doctor error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to reject doctor',
    });
  }
};

/**
 * @desc    Get hospital doctor statistics
 * @route   GET /api/nueroverse/hospital/doctor-management/doctors/statistics
 * @access  Private (Hospital)
 */
exports.getHospitalDoctorStatistics = async (req, res) => {
  try {
    const hospitalId = req.user.id;

    const [stats] = await db.query(
      `SELECT 
        COUNT(*) as total_doctors,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_count,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_count
       FROM doctors 
       WHERE hospital_id = ?`,
      [hospitalId]
    );

    return res.json({
      success: true,
      data: stats[0],
    });
  } catch (error) {
    console.error('❌ Get statistics error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
    });
  }
};

module.exports.emailFunctions = {
  sendDoctorWelcomeEmail,
};
