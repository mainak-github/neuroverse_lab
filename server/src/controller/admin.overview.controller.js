const db = require('../../config/database.config');

exports.getAdminOverview = async (req, res) => {
  try {
    // ---------- 1. DOCTORS ----------
    const [[doctorCounts]] = await db.query(
      `
      SELECT
        COUNT(*) AS totalDoctors,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approvedDoctors,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pendingDoctors
      FROM doctors
      WHERE role = 'doctor'
      `
    );

    // Approved today
    const [[approvedTodayRow]] = await db.query(
      `
      SELECT COUNT(*) AS approvedToday
      FROM doctors
      WHERE role = 'doctor'
        AND status = 'approved'
        AND DATE(verified_at) = CURDATE()
      `
    );

    // Top rated doctor (if rating column exists, otherwise set 0)
    const [[topDoctor]] = await db.query(
      `
      SELECT
        CONCAT(first_name, ' ', last_name) AS name,
        rating
      FROM doctors
      WHERE role = 'doctor' AND status = 'approved'
      ORDER BY rating DESC, total_patients DESC
      LIMIT 1
      `
    );

    // ---------- 2. USERS ----------
    const [[userCounts]] = await db.query(
      `SELECT COUNT(*) AS totalUsers FROM users`
    );

    // ---------- 3. HOSPITALS ----------
    const [[hospitalCounts]] = await db.query(
      `
      SELECT
        COUNT(*) AS totalHospitals,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pendingHospitals
      FROM hospitals
      `
    );

    // ---------- 4. DIAGNOSTIC TESTS / REPORTS ----------
    // Use diagnostic_tests table (matches your test controller)
    const [[testCounts]] = await db.query(
      `
      SELECT
        COUNT(*) AS totalTests,
        SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) AS testsToday
      FROM diagnostic_tests
      `
    );

    // If you don't have test_reports table yet, treat testsToday as testsCompleted and skip reports
    let reportsGenerated = 0;
    try {
      const [[reportCounts]] = await db.query(
        `
        SELECT
          COUNT(*) AS reportsGenerated
        FROM test_reports
        WHERE DATE(created_at) >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
        `
      );
      reportsGenerated = reportCounts.reportsGenerated || 0;
    } catch (e) {
      // table may not exist yet; ignore and keep 0
      reportsGenerated = 0;
    }

    // ---------- 5. PENDING DOCTORS ----------
    const [pendingDoctors] = await db.query(
      `
      SELECT
        d.id,
        CONCAT(d.first_name, ' ', d.last_name) AS name,
        d.specialization,
        d.medical_license_number AS license,
        DATE_FORMAT(d.created_at, '%Y-%m-%d') AS submittedDate,
        d.status
      FROM doctors d
      WHERE d.role = 'doctor' AND d.status = 'pending'
      ORDER BY d.created_at DESC
      LIMIT 20
      `
    );

    // ---------- 6. PENDING HOSPITALS ----------
    const [pendingHospitals] = await db.query(
      `
      SELECT
        h.id,
        h.hospital_name,
        h.city,
        h.contact_person_name AS contactPerson,
        DATE_FORMAT(h.created_at, '%Y-%m-%d') AS submittedDate,
        h.status
      FROM hospitals h
      WHERE h.status = 'pending'
      ORDER BY h.created_at DESC
      LIMIT 20
      `
    );

    // ---------- 7. RECENT ACTIVITY ----------
    const [recentDoctorEvents] = await db.query(
      `
      SELECT
        CASE
          WHEN status = 'approved' THEN 'Doctor approved'
          WHEN status = 'rejected' THEN 'Doctor rejected'
          WHEN status = 'pending' THEN 'Doctor submitted'
          ELSE CONCAT('Doctor ', status)
        END AS action,
        CONCAT(first_name, ' ', last_name) AS user,
        CONCAT(
          CASE
            WHEN TIMESTAMPDIFF(MINUTE, updated_at, NOW()) < 60
              THEN CONCAT(TIMESTAMPDIFF(MINUTE, updated_at, NOW()), ' mins ago')
            WHEN TIMESTAMPDIFF(HOUR, updated_at, NOW()) < 24
              THEN CONCAT(TIMESTAMPDIFF(HOUR, updated_at, NOW()), ' hours ago')
            ELSE DATE_FORMAT(updated_at, '%Y-%m-%d %H:%i')
          END
        ) AS time,
        CASE
          WHEN status = 'approved' THEN 'success'
          WHEN status = 'rejected' THEN 'error'
          ELSE 'info'
        END AS type
      FROM doctors
      WHERE role = 'doctor'
      ORDER BY updated_at DESC
      LIMIT 8
      `
    );

    const recentActivity = recentDoctorEvents;

    // ---------- 8. SYSTEM HEALTH (placeholders for now) ----------
    const systemHealth = {
      serverUptime: 99.8,
      dbHealth: 98.5,
      apiResponseScore: 90,
      apiResponseTimeMs: 45,
    };

    // ---------- 9. Build stats object ----------
    const stats = {
      totalDoctors: doctorCounts.totalDoctors || 0,
      approvedDoctors: doctorCounts.approvedDoctors || 0,
      pendingDoctors: doctorCounts.pendingDoctors || 0,

      totalUsers: userCounts.totalUsers || 0,

      totalHospitals: hospitalCounts.totalHospitals || 0,
      pendingHospitals: hospitalCounts.pendingHospitals || 0,

      totalTests: testCounts.totalTests || 0,
      testsCompleted: testCounts.testsToday || 0,

      reportsGenerated,

      approvedToday: approvedTodayRow.approvedToday || 0,

      topRatedDoctorName: topDoctor?.name || '-',
      topRatedDoctorRating: topDoctor?.rating || 0,

      // change indicators – set to neutral for now, or compute if you add history
      totalDoctorsChange: '+0%',
      totalHospitalsChange: '+0',
      totalUsersChange: '+0%',
      approvedTodayChange: '+0',
    };

    res.json({
      success: true,
      data: {
        stats,
        pendingDoctors,
        pendingHospitals,
        recentActivity,
        systemHealth,
      },
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to load admin overview',
    });
  }
};
