const db = require('../../config/database.config');

// Utility for online/offline & last seen
const ONLINE_THRESHOLD_MINUTES = 10;

function getPresenceStatus(lastActive) {
  if (!lastActive) return { online: false, lastSeen: 'Unavailable' };
  const lastActiveDate = new Date(lastActive);
  const now = new Date();
  const diffMinutes = (now - lastActiveDate) / 1000 / 60;

  if (diffMinutes <= ONLINE_THRESHOLD_MINUTES) {
    return { online: true, lastSeen: 'Online now' };
  } else if (diffMinutes < 60) {
    return { online: false, lastSeen: `Last seen ${Math.floor(diffMinutes)} mins ago` };
  } else if (diffMinutes < 1440) {
    return { online: false, lastSeen: `Last seen ${Math.floor(diffMinutes / 60)} hours ago` };
  } else {
    return { online: false, lastSeen: `Last seen ${Math.floor(diffMinutes / 1440)} days ago` };
  }
}

// Get all active doctors for users (with filters)
exports.getUserDoctors = async (req, res) => {
  try {
    const { specialization, search, location } = req.query;
    let query = `
      SELECT 
        d.id,
        d.first_name,
        d.last_name,
        CONCAT(d.first_name, ' ', d.last_name) AS name,
        d.gender,
        d.email,
        d.phone,
        d.specialization,
        d.years_of_experience as experience,
        d.qualification,
        d.hospital,
        d.department,
        d.address as location,
        d.profile_picture,
        d.is_verified as verified,
        d.status,
        d.total_patients,
        d.total_tests,
        d.last_active
      FROM doctors d
      WHERE d.role = 'doctor' AND (d.status = 'approved' OR d.status = 'pending')
    `;

    const params = [];

    if (specialization) {
      query += ' AND d.specialization = ?';
      params.push(specialization);
    }

    if (location) {
      query += ' AND d.address LIKE ?';
      params.push(`%${location}%`);
    }

    if (search) {
      query += `
        AND (
          d.first_name LIKE ? OR
          d.last_name LIKE ? OR
          CONCAT(d.first_name, ' ', d.last_name) LIKE ? OR
          d.specialization LIKE ? OR
          d.hospital LIKE ? OR
          d.department LIKE ? OR
          d.qualification LIKE ?
        )
      `;
      params.push(
        `%${search}%`, `%${search}%`, `%${search}%`,
        `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`
      );
    }

    query += ' ORDER BY d.years_of_experience DESC, d.first_name ASC';

    const [doctors] = await db.query(query, params);

    // Add online/offline and lastSeen fields to each doctor
    const doctorsWithStatus = doctors.map(doc => {
      const presence = getPresenceStatus(doc.last_active);
      
      // ✅ Format profile picture URL
      let profilePicture = null;
      if (doc.profile_picture) {
        // If it's a full URL, use it directly
        if (doc.profile_picture.startsWith('http')) {
          profilePicture = doc.profile_picture;
        } else {
          // Otherwise, construct the full URL
          profilePicture = `${req.protocol}://${req.get('host')}/${doc.profile_picture.replace(/\\/g, '/')}`;
        }
      }

      return { 
        ...doc, 
        ...presence,
        profile_picture: profilePicture 
      };
    });

    res.json({
      success: true,
      count: doctorsWithStatus.length,
      data: doctorsWithStatus,
    });
  } catch (error) {
    console.error('Get user doctors error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch doctors',
    });
  }
};



// Get doctor profile/details by ID
exports.getUserDoctorDetails = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const [doctors] = await db.query(
      `SELECT 
        d.id,
        d.first_name,
        d.last_name,
        CONCAT(d.first_name, ' ', d.last_name) AS name,
        d.gender,
        d.email,
        d.phone,
        d.specialization,
        d.years_of_experience as experience,
        d.qualification,
        d.hospital,
        d.department,
        d.address as location,
        d.is_verified as verified,
        d.status,
        d.total_patients,
        d.total_tests
      FROM doctors d
      WHERE d.id = ? AND d.role = 'doctor' AND (d.status = 'approved' OR d.status = 'pending')
      `,
      [doctorId]
    );
    if (!doctors.length) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }
    res.json({ success: true, data: doctors[0] });
  } catch (error) {
    console.error('Get doctor details error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch doctor details' });
  }
};
