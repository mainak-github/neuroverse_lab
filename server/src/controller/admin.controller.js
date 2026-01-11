const bcrypt = require('bcryptjs');
const db = require('../../config/database.config');
const { generateToken } = require('../utils/generateToken');

// @desc    Register a new admin (Only Super Admin can do this)
// @route   POST /api/admin/register
// @access  Private (Super Admin)
exports.registerAdmin = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Check if admin already exists
    const [existingAdmins] = await db.query(
      'SELECT id FROM admins WHERE email = ?',
      [email]
    );

    if (existingAdmins.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Admin with this email already exists',
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Determine permissions based on role
    const canManageAdmins = role === 'super_admin';

    // Insert admin into database
    const [result] = await db.query(
      `INSERT INTO admins (
        name, email, password, role, can_manage_admins
      ) VALUES (?, ?, ?, ?, ?)`,
      [name, email, hashedPassword, role || 'admin', canManageAdmins]
    );

    res.status(201).json({
      success: true,
      message: 'Admin registered successfully',
      data: {
        id: result.insertId,
        name,
        email,
        role: role || 'admin',
      },
    });
  } catch (error) {
    console.error('Admin registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: error.message,
    });
  }
};

// @desc    Login admin
// @route   POST /api/admin/login
// @access  Public
exports.loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('🔍 Login attempt for email:', email); // DEBUG
    console.log('🔍 Password received:', password ? 'YES' : 'NO'); // DEBUG

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    // Find admin
    const [admins] = await db.query(
      'SELECT * FROM admins WHERE email = ?',
      [email]
    );

    console.log('📊 Admins found:', admins.length); // DEBUG
    if (admins.length > 0) {
      console.log('✅ Admin exists:', {
        id: admins[0].id,
        email: admins[0].email,
        role: admins[0].role,
        is_active: admins[0].is_active
      }); // DEBUG
    }

    if (admins.length === 0) {
      console.log('❌ No admin found with this email'); // DEBUG
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const admin = admins[0];

    // Check if account is active
    if (!admin.is_active) {
      console.log('❌ Admin account is inactive'); // DEBUG
      return res.status(403).json({
        success: false,
        message: 'Your account is inactive. Please contact support.',
      });
    }

    // Check password
    console.log('🔐 Checking password...'); // DEBUG
    const isPasswordMatch = await bcrypt.compare(password, admin.password);
    console.log('🔐 Password match result:', isPasswordMatch); // DEBUG

    if (!isPasswordMatch) {
      console.log('❌ Password incorrect'); // DEBUG
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Update last login
    await db.query(
      'UPDATE admins SET last_login = NOW() WHERE id = ?',
      [admin.id]
    );

    // Generate token with admin role
    const token = generateToken(admin.id, admin.role);
    console.log('✅ Login successful, token generated'); // DEBUG

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        permissions: {
          canApproveDoctors: admin.can_approve_doctors,
          canManageUsers: admin.can_manage_users,
          canViewReports: admin.can_view_reports,
          canManageAdmins: admin.can_manage_admins,
        },
        token,
      },
    });
  } catch (error) {
    console.error('❌ Admin login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message,
    });
  }
};


// @desc    Get admin profile
// @route   GET /api/admin/profile
// @access  Private (Admin)
exports.getAdminProfile = async (req, res) => {
  try {
    const [admins] = await db.query(
      `SELECT id, name, email, role, can_approve_doctors, can_manage_users, 
       can_view_reports, can_manage_admins, is_active, created_at, last_login 
       FROM admins WHERE id = ?`,
      [req.user.id]
    );

    if (admins.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found',
      });
    }

    res.json({
      success: true,
      data: admins[0],
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get profile',
      error: error.message,
    });
  }
};

// @desc    Get all pending doctors for approval
// @route   GET /api/admin/doctors/pending
// @access  Private (Admin)
exports.getPendingDoctors = async (req, res) => {
  try {
    const [doctors] = await db.query(
      `SELECT id, first_name, last_name, email, phone, medical_license_number, 
       specialization, qualification, hospital, department, license_document, 
       degree_document, id_document, created_at 
       FROM doctors WHERE status = 'pending' 
       ORDER BY created_at DESC`
    );

    res.json({
      success: true,
      count: doctors.length,
      data: doctors,
    });
  } catch (error) {
    console.error('Get pending doctors error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get pending doctors',
      error: error.message,
    });
  }
};

// @desc    Approve doctor
// @route   PUT /api/admin/doctors/:id/approve
// @access  Private (Admin)
exports.approveDoctor = async (req, res) => {
  try {
    const { id } = req.params;

    await db.query(
      `UPDATE doctors 
       SET status = 'approved', is_verified = TRUE, verified_at = NOW(), verified_by = ? 
       WHERE id = ?`,
      [req.user.id, id]
    );

    res.json({
      success: true,
      message: 'Doctor approved successfully',
    });
  } catch (error) {
    console.error('Approve doctor error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve doctor',
      error: error.message,
    });
  }
};

// @desc    Reject doctor
// @route   PUT /api/admin/doctors/:id/reject
// @access  Private (Admin)
exports.rejectDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    await db.query(
      'UPDATE doctors SET status = ?, rejection_reason = ? WHERE id = ?',
      ['rejected', reason, id]
    );

    res.json({
      success: true,
      message: 'Doctor rejected',
    });
  } catch (error) {
    console.error('Reject doctor error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reject doctor',
      error: error.message,
    });
  }
};

// @desc    Get all doctors
// @route   GET /api/admin/doctors
// @access  Private (Admin)
exports.getAllDoctors = async (req, res) => {
  try {
    const [doctors] = await db.query(
      `SELECT id, first_name, last_name, email, phone, medical_license_number, 
       specialization, qualification, hospital, department, status, is_verified, 
       total_patients, total_tests, created_at, last_login 
       FROM doctors 
       ORDER BY created_at DESC`
    );

    res.json({
      success: true,
      count: doctors.length,
      data: doctors,
    });
  } catch (error) {
    console.error('Get all doctors error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get doctors',
      error: error.message,
    });
  }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private (Admin)
exports.getAllUsers = async (req, res) => {
  try {
    const [users] = await db.query(
      `SELECT id, first_name, last_name, email, phone, date_of_birth, gender, 
       is_active, created_at, last_login 
       FROM users 
       ORDER BY created_at DESC`
    );

    res.json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get users',
      error: error.message,
    });
  }
};

// @desc    Get dashboard statistics
// @route   GET /api/admin/stats
// @access  Private (Admin)
exports.getDashboardStats = async (req, res) => {
  try {
    // Get total counts
    const [doctorCount] = await db.query('SELECT COUNT(*) as count FROM doctors');
    const [userCount] = await db.query('SELECT COUNT(*) as count FROM users');
    const [pendingCount] = await db.query("SELECT COUNT(*) as count FROM doctors WHERE status = 'pending'");
    const [approvedCount] = await db.query("SELECT COUNT(*) as count FROM doctors WHERE status = 'approved'");

    res.json({
      success: true,
      data: {
        totalDoctors: doctorCount[0].count,
        totalUsers: userCount[0].count,
        pendingDoctors: pendingCount[0].count,
        approvedDoctors: approvedCount[0].count,
      },
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get statistics',
      error: error.message,
    });
  }
};

// @desc    Change password
// @route   PUT /api/admin/change-password
// @access  Private (Admin)
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const [admins] = await db.query(
      'SELECT password FROM admins WHERE id = ?',
      [req.user.id]
    );

    if (admins.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found',
      });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, admins[0].password);
    if (!isMatch) {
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
      'UPDATE admins SET password = ? WHERE id = ?',
      [hashedPassword, req.user.id]
    );

    res.json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change password',
      error: error.message,
    });
  }
};
