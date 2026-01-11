const db = require('../../config/database.config');

// helper for safely parsing JSON / comma text
const safeParseToArray = (value) => {
  if (!value) return null;
  // Already an array
  if (Array.isArray(value)) return value;
  // Try JSON
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : parsed;
  } catch {
    // fallback: comma-separated string -> array
    return value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
};

// ========== LIST HOSPITALS WITH FILTERS (PUBLIC USER) ==========
exports.getHospitals = async (req, res) => {
  try {
    const { search, city, type, min_rating } = req.query;

    let sql = `
      SELECT 
        h.id,
        h.hospital_name,
        h.hospital_code,
        h.hospital_type,
        h.address,
        h.city,
        h.state,
        h.phone,
        h.email,
        h.website,
        h.accreditation_type,
        h.emergency_available,
        h.ambulance_available,
        h.pharmacy_available,
        h.lab_available,
        h.blood_bank_available,
        h.accepts_insurance,
        h.specializations,
        h.services,
        h.rating,
        h.review_count,
        h.total_doctors,
        h.departments_count,
        h.tests_count
      FROM hospitals h
      WHERE h.is_active = TRUE
        AND h.status = 'approved'
    `;
    const params = [];

    if (search) {
      sql += ` AND (
        h.hospital_name LIKE ?
        OR h.city LIKE ?
        OR h.hospital_type LIKE ?
        OR h.specializations LIKE ?
      )`;
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    if (city) {
      sql += ` AND h.city = ?`;
      params.push(city);
    }

    if (type) {
      sql += ` AND h.hospital_type = ?`;
      params.push(type);
    }

    if (min_rating) {
      sql += ` AND h.rating >= ?`;
      params.push(Number(min_rating));
    }

    sql += ` ORDER BY h.rating DESC, h.hospital_name ASC`;

    const [rows] = await db.query(sql, params);

    const data = rows.map((h) => ({
      ...h,
      specializations: safeParseToArray(h.specializations),
      services: safeParseToArray(h.services),
    }));

    return res.json({ success: true, count: data.length, data });
  } catch (err) {
    console.error('getHospitals error:', err);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to fetch hospitals' });
  }
};

// ========== SINGLE HOSPITAL DETAILS (PUBLIC USER) ==========
exports.getHospitalById = async (req, res) => {
  try {
    const { id } = req.params;

    const [[hospital]] = await db.query(
      `
      SELECT 
        h.*,
        h.total_doctors,
        h.departments_count,
        h.tests_count
      FROM hospitals h
      WHERE h.id = ? AND h.is_active = TRUE AND h.status = 'approved'
      `,
      [id]
    );

    if (!hospital) {
      return res
        .status(404)
        .json({ success: false, message: 'Hospital not found' });
    }

    hospital.specializations = safeParseToArray(hospital.specializations);
    hospital.services = safeParseToArray(hospital.services);
    hospital.payment_methods = safeParseToArray(hospital.payment_methods);
    hospital.images = safeParseToArray(hospital.images);
    hospital.documents = safeParseToArray(hospital.documents);

    return res.json({
      success: true,
      data: hospital,
    });
  } catch (err) {
    console.error('getHospitalById error:', err);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to fetch hospital' });
  }
};

// ========== CITIES FOR FILTER ==========
exports.getHospitalCities = async (req, res) => {
  try {
    const [rows] = await db.query(
      `
      SELECT city, COUNT(*) AS count
      FROM hospitals
      WHERE is_active = TRUE 
        AND status = 'approved'
        AND city IS NOT NULL 
        AND city <> ''
      GROUP BY city
      ORDER BY city ASC
      `
    );

    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('getHospitalCities error:', err);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to fetch cities' });
  }
};

// ========== TYPES FOR FILTER ==========
exports.getHospitalTypes = async (req, res) => {
  try {
    const [rows] = await db.query(
      `
      SELECT DISTINCT hospital_type
      FROM hospitals
      WHERE is_active = TRUE 
        AND status = 'approved'
        AND hospital_type IS NOT NULL 
        AND hospital_type <> ''
      ORDER BY hospital_type ASC
      `
    );

    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('getHospitalTypes error:', err);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to fetch types' });
  }
};
