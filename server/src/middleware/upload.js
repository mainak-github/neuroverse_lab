const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Create upload directories if they don't exist
const createUploadDirs = () => {
  const dirs = [
    'uploads',
    'uploads/doctors',
    'uploads/doctors/licenses',
    'uploads/doctors/degrees',
    'uploads/doctors/ids',
    'uploads/users',
    'uploads/users/profiles',
  ];
  
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`✅ Created directory: ${dir}`);
    }
  });
};

// Initialize directories
createUploadDirs();

// Configure multer storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    let uploadPath = 'uploads/';
    
    // Determine folder based on fieldname and route
    if (file.fieldname === 'licenseDocument') {
      uploadPath += 'doctors/licenses/';
    } else if (file.fieldname === 'degreeDocument') {
      uploadPath += 'doctors/degrees/';
    } else if (file.fieldname === 'idDocument') {
      uploadPath += 'doctors/ids/';
    } else if (file.fieldname === 'profileImage') {
      uploadPath += 'users/profiles/';
    } else {
      uploadPath += 'doctors/'; // Default
    }
    
    cb(null, uploadPath);
  },
  
  filename: function (req, file, cb) {
    // Create unique filename: fieldname-timestamp-randomstring.ext
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const filename = file.fieldname + '-' + uniqueSuffix + ext;
    cb(null, filename);
  }
});

// File filter - only allow specific file types
const fileFilter = (req, file, cb) => {
  // Allowed file extensions
  const allowedExtensions = /jpeg|jpg|png|pdf/;
  
  // Check extension
  const extname = allowedExtensions.test(
    path.extname(file.originalname).toLowerCase()
  );
  
  // Check mimetype
  const mimetype = allowedExtensions.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG and PDF files are allowed!'), false);
  }
};

// Multer upload configuration
const upload = multer({
  storage: storage,
  limits: { 
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 // 5MB default
  },
  fileFilter: fileFilter
});

module.exports = upload;
