const jwt = require('jsonwebtoken');

//  PROTECT - Verify Token
exports.protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized - No token provided',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    req.user = {
      id: decoded.id,
      role: decoded.role
    };
    
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized - Invalid token',
    });
  }
};

//  ADMIN AUTH
exports.adminAuth = async (req, res, next) => {
  if (req.user.role === 'admin' || req.user.role === 'super_admin') {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin role required.',
    });
  }
};

//  DOCTOR AUTH
exports.doctorAuth = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized. Token missing or invalid.'
    });
  }

  if (req.user.role !== 'doctor') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Doctor role required.'
    });
  }

  next();
};


//  USER AUTH
exports.userAuth = async (req, res, next) => {
  if (req.user.role === 'user') {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Access denied. User role required.',
    });
  }
};

//  SUPER ADMIN AUTH
exports.superAdminAuth = async (req, res, next) => {
  if (req.user.role === 'super_admin') {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Super Admin role required.',
    });
  }
};



exports.hospitalAuth = async (req, res, next) => {
  if (req.user.role === 'hospital') {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Hospital role required.',
    });
  }
};
