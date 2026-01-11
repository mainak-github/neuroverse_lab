const express = require('express');
const path = require('path');
const multer = require('multer');
const router = express.Router();

const {
  createPost,
  updatePost,
  getMyPosts,
  getPublicPosts,
  getPostBySlug,
  adminListPosts,
  adminApprovePost,
  adminRejectPost,
  uploadBlogCover,
} = require('../controller/blog.controller');

// ========== MULTER SETUP FOR COVER UPLOAD ==========
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads/blog-covers'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path
      .basename(file.originalname, ext)
      .replace(/\s+/g, '-')
      .toLowerCase();
    cb(null, `${Date.now()}-${base}${ext}`);
  },
});
const upload = multer({ storage });

// user-auth middleware, admin-auth middleware after you wire them
// const { verifyUser, verifyAdmin } = require('../middleware/auth');

// ========== PUBLIC ==========
router.get('/public', getPublicPosts);
router.get('/public/:slug', getPostBySlug);

// ========== AUTHOR ENDPOINTS ==========
router.post('/', /* verifyUser, */ createPost);
router.put('/:id', /* verifyUser, */ updatePost);
router.get('/me', /* verifyUser, */ getMyPosts);

// ========== ADMIN ENDPOINTS ==========
router.get('/admin', /* verifyAdmin, */ adminListPosts);
router.post('/admin/:id/approve', /* verifyAdmin, */ adminApprovePost);
router.post('/admin/:id/reject', /* verifyAdmin, */ adminRejectPost);

// ========== COVER IMAGE UPLOAD ==========
router.post(
  '/upload-cover',
  /* verifyUser, */ upload.single('file'),
  uploadBlogCover
);

module.exports = router;
