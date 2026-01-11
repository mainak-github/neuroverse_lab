const path = require('path');
const fs = require('fs');
const db = require('../../config/database.config');
const slugify = require('slugify'); // npm i slugify multer

// ================== SLUG HELPERS ==================

// Helper: generate unique slug
async function generateUniqueSlug(title) {
  const base = slugify(title, { lower: true, strict: true });
  let slug = base;
  let i = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const [[row]] = await db.query(
      'SELECT id FROM blog_posts WHERE slug = ? LIMIT 1',
      [slug]
    );
    if (!row) break;
    slug = `${base}-${i++}`;
  }
  return slug;
}

// ================== USER: CREATE ==================

exports.createPost = async (req, res) => {
  try {
    // when not using auth middleware, author_id comes from body (localStorage ID)
    const authorId = (req.user && req.user.id) || req.body.author_id;

    const { title, content, cover_image_url, excerpt, tags, status } = req.body;

    if (!authorId) {
      return res.status(400).json({ success: false, message: 'author_id is required' });
    }
    if (!title || !content) {
      return res
        .status(400)
        .json({ success: false, message: 'Title and content are required' });
    }

    const slug = await generateUniqueSlug(title);
    const words = content.split(/\s+/).length;
    const read_time_min = Math.max(1, Math.round(words / 200));

    const finalStatus = status === 'draft' ? 'draft' : 'pending';

    const [result] = await db.query(
      `INSERT INTO blog_posts 
       (author_id, title, slug, content, cover_image_url, excerpt, tags, status, read_time_min)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        authorId,
        title,
        slug,
        content,
        cover_image_url || null,
        excerpt || null,
        tags || null,
        finalStatus,
        read_time_min,
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Post submitted successfully',
      data: { id: result.insertId, slug, status: finalStatus },
    });
  } catch (err) {
    console.error('Create blog post error:', err);
    res.status(500).json({ success: false, message: 'Failed to create post' });
  }
};

// ================== USER: UPDATE ==================

exports.updatePost = async (req, res) => {
  try {
    const postId = req.params.id;
    const authorId = (req.user && req.user.id) || req.body.author_id;

    const [[post]] = await db.query('SELECT * FROM blog_posts WHERE id = ?', [
      postId,
    ]);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // if you are not using req.user, this check will effectively be "own post only"
    if (authorId && post.author_id !== Number(authorId) && !(req.user && req.user.is_admin)) {
      return res.status(403).json({ success: false, message: 'Not allowed' });
    }

    const { title, content, cover_image_url, excerpt, tags, status } = req.body;

    let slug = post.slug;
    let read_time_min = post.read_time_min;

    if (title && title !== post.title) {
      slug = await generateUniqueSlug(title);
    }
    if (content) {
      const words = content.split(/\s+/).length;
      read_time_min = Math.max(1, Math.round(words / 200));
    }

    // If author edits, push it back to pending unless admin explicitly approves
    let nextStatus = post.status;
    const isAdmin = req.user && req.user.is_admin;

    if (!isAdmin) {
      nextStatus = status === 'draft' ? 'draft' : 'pending';
    } else if (status) {
      nextStatus = status;
    }

    await db.query(
      `UPDATE blog_posts
       SET title = ?, slug = ?, content = ?, cover_image_url = ?, excerpt = ?, tags = ?, status = ?, read_time_min = ?
       WHERE id = ?`,
      [
        title || post.title,
        slug,
        content || post.content,
        cover_image_url ?? post.cover_image_url,
        excerpt ?? post.excerpt,
        tags ?? post.tags,
        nextStatus,
        read_time_min,
        postId,
      ]
    );

    res.json({
      success: true,
      message: 'Post updated successfully',
      data: { slug, status: nextStatus },
    });
  } catch (err) {
    console.error('Update blog post error:', err);
    res
      .status(500)
      .json({ success: false, message: 'Failed to update post' });
  }
};

// ================== USER: LIST OWN POSTS ==================

exports.getMyPosts = async (req, res) => {
  try {
    const authorId = (req.user && req.user.id) || req.query.author_id;
    if (!authorId) {
      return res
        .status(400)
        .json({ success: false, message: 'author_id is required' });
    }

    const [rows] = await db.query(
      `SELECT id, title, slug, status, created_at, updated_at, cover_image_url, read_time_min
       FROM blog_posts
       WHERE author_id = ?
       ORDER BY created_at DESC`,
      [authorId]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Get my posts error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch posts' });
  }
};

// ================== PUBLIC LIST ==================

exports.getPublicPosts = async (req, res) => {
  try {
    const { search, tag } = req.query;
    let sql = `
      SELECT id, title, slug, excerpt, cover_image_url, read_time_min, published_at, views_count, tags
      FROM blog_posts
      WHERE status = 'approved'
    `;
    const params = [];

    if (search) {
      sql += ' AND (title LIKE ? OR content LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (tag) {
      sql += ' AND FIND_IN_SET(?, tags)';
      params.push(tag);
    }

    sql += ' ORDER BY published_at DESC, created_at DESC';

    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Get public posts error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch posts' });
  }
};

// ================== PUBLIC SINGLE ==================

exports.getPostBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const [[post]] = await db.query(
      `SELECT * FROM blog_posts WHERE slug = ? AND status = 'approved'`,
      [slug]
    );
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // increment views
    await db.query(
      'UPDATE blog_posts SET views_count = views_count + 1 WHERE id = ?',
      [post.id]
    );

    res.json({ success: true, data: post });
  } catch (err) {
    console.error('Get post by slug error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch post' });
  }
};

// ================== ADMIN LIST ==================

exports.adminListPosts = async (req, res) => {
  try {
    const { status } = req.query; // pending/approved/rejected/draft
    let sql = `
      SELECT 
        p.*,
        CONCAT(d.first_name, ' ', d.last_name) AS author_name
      FROM blog_posts p
      LEFT JOIN doctors d ON p.author_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      sql += ' AND p.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY p.created_at DESC';

    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Admin list posts error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch posts' });
  }
};

// ================== ADMIN APPROVE ==================

exports.adminApprovePost = async (req, res) => {
  try {
    const id = req.params.id;

    await db.query(
      `UPDATE blog_posts
       SET status = 'approved',
           rejection_reason = NULL,
           published_at = IF(published_at IS NULL, NOW(), published_at)
       WHERE id = ?`,
      [id]
    );

    res.json({ success: true, message: 'Post approved' });
  } catch (err) {
    console.error('Approve post error:', err);
    res.status(500).json({ success: false, message: 'Failed to approve post' });
  }
};

// ================== ADMIN REJECT ==================

exports.adminRejectPost = async (req, res) => {
  try {
    const id = req.params.id;
    const { reason } = req.body;

    await db.query(
      `UPDATE blog_posts
       SET status = 'rejected', rejection_reason = ?
       WHERE id = ?`,
      [reason || null, id]
    );

    res.json({ success: true, message: 'Post rejected' });
  } catch (err) {
    console.error('Reject post error:', err);
    res.status(500).json({ success: false, message: 'Failed to reject post' });
  }
};

// ================== COVER IMAGE UPLOAD ==================
//
// POST /api/nueroverse/blog/upload-cover
// Use multer middleware in route to populate req.file

exports.uploadBlogCover = async (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: 'No file uploaded' });
    }

    // Assuming you save to /uploads/blog-covers and serve it statically
    const relativePath = `/uploads/blog-covers/${req.file.filename}`;
    const fullUrl =
      (process.env.PUBLIC_BASE_URL || '') + relativePath; // e.g. https://yourdomain.com

    return res.json({
      success: true,
      message: 'Cover uploaded successfully',
      url: fullUrl,
      path: relativePath,
    });
  } catch (err) {
    console.error('Upload blog cover error:', err);
    res
      .status(500)
      .json({ success: false, message: 'Failed to upload cover image' });
  }
};
