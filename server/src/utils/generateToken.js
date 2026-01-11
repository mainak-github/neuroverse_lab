const jwt = require('jsonwebtoken');

exports.generateToken = (id, role) => {
  return jwt.sign(
    { 
      id, 
      role // 'doctor', 'user', or 'admin'
    }, 
    process.env.JWT_SECRET, 
    {
      expiresIn: process.env.JWT_EXPIRE || '30d',
    }
  );
};
