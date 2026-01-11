const db = require('../../config/database.config');

// ==================== USER-FACING TEST ENDPOINTS ====================

// Get all active tests for users (with filters)
exports.getUserTests = async (req, res) => {
  try {
    const { category_id, search, location_id, min_price, max_price, sort_by } = req.query;
    
    let query = `
      SELECT 
        dt.*,
        tc.name as category_name,
        tc.icon as category_icon,
        parent_tc.name as parent_category_name,
        COUNT(DISTINCT tlm.location_id) as location_count,
        GROUP_CONCAT(DISTINCT ll.city) as available_cities
      FROM diagnostic_tests dt
      LEFT JOIN test_categories tc ON dt.category_id = tc.id
      LEFT JOIN test_categories parent_tc ON tc.parent_id = parent_tc.id
      LEFT JOIN test_location_mapping tlm ON dt.id = tlm.test_id AND tlm.is_available = TRUE
      LEFT JOIN lab_locations ll ON tlm.location_id = ll.id
      WHERE dt.is_active = TRUE
    `;
    
    const params = [];
    
    // Filter by category
    if (category_id) {
      query += ' AND dt.category_id = ?';
      params.push(category_id);
    }
    
    // Search by name or code
    if (search) {
      query += ' AND (dt.test_name LIKE ? OR dt.test_code LIKE ? OR dt.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    
    // Filter by price range
    if (min_price) {
      query += ' AND dt.base_price >= ?';
      params.push(min_price);
    }
    
    if (max_price) {
      query += ' AND dt.base_price <= ?';
      params.push(max_price);
    }
    
    query += ' GROUP BY dt.id';
    
    // Filter by location (after grouping)
    if (location_id) {
      query += ' HAVING FIND_IN_SET(?, GROUP_CONCAT(DISTINCT tlm.location_id))';
      params.push(location_id);
    }
    
    // Sort
    if (sort_by === 'price_low') {
      query += ' ORDER BY dt.base_price ASC';
    } else if (sort_by === 'price_high') {
      query += ' ORDER BY dt.base_price DESC';
    } else if (sort_by === 'popular') {
      query += ' ORDER BY location_count DESC, dt.test_name ASC';
    } else if (sort_by === 'name') {
      query += ' ORDER BY dt.test_name ASC';
    } else {
      query += ' ORDER BY dt.test_name ASC';
    }
    
    const [tests] = await db.query(query, params);
    
    res.json({
      success: true,
      count: tests.length,
      data: tests
    });
  } catch (error) {
    console.error('Get user tests error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tests'
    });
  }
};

// Get test details by ID
exports.getUserTestDetails = async (req, res) => {
  try {
    const { testId } = req.params;
    
    // Get test details
    const [tests] = await db.query(`
      SELECT 
        dt.*,
        tc.name as category_name,
        tc.icon as category_icon,
        parent_tc.name as parent_category_name
      FROM diagnostic_tests dt
      LEFT JOIN test_categories tc ON dt.category_id = tc.id
      LEFT JOIN test_categories parent_tc ON tc.parent_id = parent_tc.id
      WHERE dt.id = ? AND dt.is_active = TRUE
    `, [testId]);
    
    if (tests.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test not found'
      });
    }
    
    // Get test parameters
    const [parameters] = await db.query(
      'SELECT * FROM test_parameters WHERE test_id = ? ORDER BY sequence_order',
      [testId]
    );
    
    // Get available locations with pricing
    const [locations] = await db.query(`
      SELECT 
        ll.*,
        tlm.price_override,
        COALESCE(tlm.price_override, dt.base_price) as final_price
      FROM test_location_mapping tlm
      JOIN lab_locations ll ON tlm.location_id = ll.id
      JOIN diagnostic_tests dt ON tlm.test_id = dt.id
      WHERE tlm.test_id = ? AND tlm.is_available = TRUE AND ll.is_active = TRUE
      ORDER BY ll.city, ll.name
    `, [testId]);
    
    res.json({
      success: true,
      data: {
        ...tests[0],
        parameters,
        locations
      }
    });
  } catch (error) {
    console.error('Get test details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch test details'
    });
  }
};

// Get all categories for user
exports.getUserCategories = async (req, res) => {
  try {
    const [categories] = await db.query(`
      SELECT 
        c.*,
        COUNT(DISTINCT dt.id) as test_count
      FROM test_categories c
      LEFT JOIN diagnostic_tests dt ON c.id = dt.category_id AND dt.is_active = TRUE
      WHERE c.is_active = TRUE
      GROUP BY c.id
      HAVING test_count > 0
      ORDER BY c.level, c.display_order, c.name
    `);
    
    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories'
    });
  }
};

// Get all locations for user
exports.getUserLocations = async (req, res) => {
  try {
    const [locations] = await db.query(`
      SELECT DISTINCT
        ll.*,
        COUNT(DISTINCT tlm.test_id) as test_count
      FROM lab_locations ll
      JOIN test_location_mapping tlm ON ll.id = tlm.location_id
      WHERE ll.is_active = TRUE AND tlm.is_available = TRUE
      GROUP BY ll.id
      HAVING test_count > 0
      ORDER BY ll.city, ll.name
    `);
    
    res.json({
      success: true,
      data: locations
    });
  } catch (error) {
    console.error('Get locations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch locations'
    });
  }
};

// module.exports = {
//   getUserTests,
//   getUserTestDetails,
//   getUserCategories,
//   getUserLocations
// };
