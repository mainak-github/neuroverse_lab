const db = require('../../config/database.config');

// ==================== TESTS ====================

// Create Test with Location Mapping (Hospital Specific)
exports.createHospitalTest = async (req, res) => {
  try {
    const hospitalId = req.user.id; // Hospital ID from auth
    
    const {
      test_code, test_name, category_id, description, sample_type, sample_volume,
      preparation_instructions, base_price, discounted_price,
      report_delivery_time, fasting_required, is_home_collection_available,
      is_active, location_ids
    } = req.body;

    // Validate required fields
    if (!test_name || !category_id || !base_price) {
      return res.status(400).json({
        success: false,
        message: 'Test name, category, and base price are required'
      });
    }

    // Check if test_code already exists for this hospital
    if (test_code) {
      const [existing] = await db.query(
        'SELECT id FROM diagnostic_tests WHERE test_code = ? AND hospital_id = ?',
        [test_code, hospitalId]
      );

      if (existing.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Test code already exists for your hospital'
        });
      }
    }

    // Insert test into diagnostic_tests table
    const [result] = await db.query(
      `INSERT INTO diagnostic_tests (
        hospital_id, test_code, test_name, category_id, description, sample_type, sample_volume,
        preparation_instructions, base_price, discounted_price,
        report_delivery_time, fasting_required, is_home_collection_available,
        is_active, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        hospitalId, test_code, test_name, category_id, description, sample_type, sample_volume,
        preparation_instructions, base_price, discounted_price,
        report_delivery_time, fasting_required || false,
        is_home_collection_available !== false,
        is_active !== false, hospitalId
      ]
    );

    const testId = result.insertId;

    // Link test to locations if provided
    if (location_ids && location_ids.length > 0) {
      const locationValues = location_ids.map(locId => [testId, locId]);
      await db.query(
        'INSERT INTO test_location_mapping (test_id, location_id) VALUES ?',
        [locationValues]
      );
    }

    res.status(201).json({
      success: true,
      message: 'Test created successfully',
      data: { id: testId, test_code, test_name }
    });
  } catch (error) {
    console.error('Create hospital test error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create test',
      error: error.message
    });
  }
};

// Get All Tests for Hospital
exports.getAllHospitalTests = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    
    const [tests] = await db.query(`
      SELECT 
        dt.*,
        tc.name as category_name,
        tc.level as category_level,
        tc.path as category_path,
        parent_tc.name as parent_category_name,
        COUNT(DISTINCT tlm.location_id) as location_count
      FROM diagnostic_tests dt
      LEFT JOIN test_categories tc ON dt.category_id = tc.id
      LEFT JOIN test_categories parent_tc ON tc.parent_id = parent_tc.id
      LEFT JOIN test_location_mapping tlm ON dt.id = tlm.test_id AND tlm.is_available = TRUE
      WHERE dt.hospital_id = ?
      GROUP BY dt.id
      ORDER BY dt.created_at DESC
    `, [hospitalId]);

    res.json({ success: true, count: tests.length, data: tests });
  } catch (error) {
    console.error('Get hospital tests error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch tests' });
  }
};

// Get Test By ID with Locations
exports.getHospitalTestById = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    
    const [tests] = await db.query(
      `SELECT 
        dt.*, 
        tc.name as category_name,
        tc.level as category_level,
        parent_tc.name as parent_category_name
       FROM diagnostic_tests dt
       LEFT JOIN test_categories tc ON dt.category_id = tc.id
       LEFT JOIN test_categories parent_tc ON tc.parent_id = parent_tc.id
       WHERE dt.id = ? AND dt.hospital_id = ?`,
      [req.params.id, hospitalId]
    );

    if (tests.length === 0) {
      return res.status(404).json({ success: false, message: 'Test not found' });
    }

    // Get parameters
    const [parameters] = await db.query(
      'SELECT * FROM test_parameters WHERE test_id = ? ORDER BY sequence_order',
      [req.params.id]
    );

    // Get linked locations
    const [locations] = await db.query(
      `SELECT ll.*, tlm.price_override, tlm.is_available
       FROM test_location_mapping tlm
       JOIN lab_locations ll ON tlm.location_id = ll.id
       WHERE tlm.test_id = ? AND ll.hospital_id = ?`,
      [req.params.id, hospitalId]
    );

    res.json({
      success: true,
      data: { ...tests[0], parameters, locations }
    });
  } catch (error) {
    console.error('Get hospital test error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch test' });
  }
};

// Update Test
exports.updateHospitalTest = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const testId = req.params.id;
    
    const {
      test_code, test_name, category_id, description, sample_type, sample_volume,
      preparation_instructions, base_price, discounted_price,
      report_delivery_time, fasting_required, is_home_collection_available,
      is_active, location_ids
    } = req.body;

    // Verify test belongs to hospital
    const [existing] = await db.query(
      'SELECT id FROM diagnostic_tests WHERE id = ? AND hospital_id = ?',
      [testId, hospitalId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test not found or access denied'
      });
    }

    await db.query(
      `UPDATE diagnostic_tests SET 
       test_code = ?, test_name = ?, category_id = ?, description = ?,
       sample_type = ?, sample_volume = ?, preparation_instructions = ?,
       base_price = ?, discounted_price = ?, report_delivery_time = ?,
       fasting_required = ?, is_home_collection_available = ?, is_active = ?
       WHERE id = ? AND hospital_id = ?`,
      [
        test_code, test_name, category_id, description, sample_type, sample_volume,
        preparation_instructions, base_price, discounted_price, report_delivery_time,
        fasting_required, is_home_collection_available, is_active !== false,
        testId, hospitalId
      ]
    );

    // Update location mappings if provided
    if (location_ids) {
      await db.query('DELETE FROM test_location_mapping WHERE test_id = ?', [testId]);
      
      if (location_ids.length > 0) {
        const locationValues = location_ids.map(locId => [testId, locId]);
        await db.query(
          'INSERT INTO test_location_mapping (test_id, location_id) VALUES ?',
          [locationValues]
        );
      }
    }

    res.json({ success: true, message: 'Test updated successfully' });
  } catch (error) {
    console.error('Update hospital test error:', error);
    res.status(500).json({ success: false, message: 'Failed to update test' });
  }
};

// Delete Test
exports.deleteHospitalTest = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const testId = req.params.id;

    // Verify test belongs to hospital
    const [existing] = await db.query(
      'SELECT id FROM diagnostic_tests WHERE id = ? AND hospital_id = ?',
      [testId, hospitalId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test not found or access denied'
      });
    }

    await db.query('DELETE FROM diagnostic_tests WHERE id = ? AND hospital_id = ?', [testId, hospitalId]);
    res.json({ success: true, message: 'Test deleted successfully' });
  } catch (error) {
    console.error('Delete hospital test error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete test' });
  }
};

// Link Test to Locations
exports.linkTestToLocations = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const { test_id, location_ids } = req.body;

    if (!location_ids || location_ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one location'
      });
    }

    // Verify test belongs to hospital
    const [existing] = await db.query(
      'SELECT id FROM diagnostic_tests WHERE id = ? AND hospital_id = ?',
      [test_id, hospitalId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test not found or access denied'
      });
    }

    await db.query('DELETE FROM test_location_mapping WHERE test_id = ?', [test_id]);

    const values = location_ids.map(location_id => [test_id, location_id]);
    await db.query(
      'INSERT INTO test_location_mapping (test_id, location_id) VALUES ?',
      [values]
    );

    res.json({
      success: true,
      message: 'Test linked to locations successfully'
    });
  } catch (error) {
    console.error('Link test to locations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to link test to locations'
    });
  }
};

// Get Test Locations
exports.getTestLocations = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    
    const [locations] = await db.query(
      `SELECT ll.*, tlm.is_available, tlm.price_override
       FROM test_location_mapping tlm
       JOIN lab_locations ll ON tlm.location_id = ll.id
       WHERE tlm.test_id = ? AND ll.hospital_id = ?`,
      [req.params.testId, hospitalId]
    );

    res.json({
      success: true,
      data: locations
    });
  } catch (error) {
    console.error('Get test locations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch test locations'
    });
  }
};

// ==================== HIERARCHICAL CATEGORIES ====================

// Create Category with Parent Support
exports.createTestCategory = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const { name, description, icon, parent_id, display_order } = req.body;
    
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required'
      });
    }
    
    let level = 0;
    let path = '';
    
    // If has parent, calculate level and path
    if (parent_id) {
      const [parents] = await db.query(
        'SELECT level, path FROM test_categories WHERE id = ? AND hospital_id = ?',
        [parent_id, hospitalId]
      );
      
      if (parents.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Parent category not found'
        });
      }
      
      level = parents[0].level + 1;
      
      // Max 3 levels (0, 1, 2)
      if (level > 2) {
        return res.status(400).json({
          success: false,
          message: 'Maximum category depth (3 levels) reached'
        });
      }
      
      path = parents[0].path ? `${parents[0].path}/${parent_id}` : `${parent_id}`;
      
      // Update parent to mark it has children
      await db.query(
        'UPDATE test_categories SET has_children = TRUE WHERE id = ? AND hospital_id = ?',
        [parent_id, hospitalId]
      );
    }
    
    const [result] = await db.query(
      `INSERT INTO test_categories 
       (hospital_id, name, description, icon, parent_id, level, path, display_order) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [hospitalId, name, description, icon || null, parent_id || null, level, path, display_order || 0]
    );

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: { id: result.insertId, name, level }
    });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to create category',
      error: error.message 
    });
  }
};

// Get All Categories with Hierarchy
exports.getAllCategories = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const { include_tree } = req.query;
    
    const [categories] = await db.query(`
      SELECT 
        c.*,
        COUNT(DISTINCT dt.id) as test_count,
        pc.name as parent_name
      FROM test_categories c
      LEFT JOIN diagnostic_tests dt ON c.id = dt.category_id AND dt.is_active = TRUE AND dt.hospital_id = ?
      LEFT JOIN test_categories pc ON c.parent_id = pc.id
      WHERE c.hospital_id = ? AND c.is_active = TRUE
      GROUP BY c.id
      ORDER BY c.level, c.display_order, c.name
    `, [hospitalId, hospitalId]);

    // Build tree structure if requested
    if (include_tree === 'true') {
      const tree = buildCategoryTree(categories);
      return res.json({ 
        success: true, 
        count: categories.length,
        data: categories,
        tree: tree 
      });
    }

    res.json({ 
      success: true, 
      count: categories.length, 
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

// Helper function to build tree structure
function buildCategoryTree(categories) {
  const categoryMap = {};
  const tree = [];

  // Create a map of categories
  categories.forEach(cat => {
    categoryMap[cat.id] = { ...cat, children: [] };
  });

  // Build tree
  categories.forEach(cat => {
    if (cat.parent_id === null) {
      tree.push(categoryMap[cat.id]);
    } else if (categoryMap[cat.parent_id]) {
      categoryMap[cat.parent_id].children.push(categoryMap[cat.id]);
    }
  });

  return tree;
}

// Get Category Tree
exports.getCategoryTree = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    
    const [categories] = await db.query(`
      SELECT 
        c.*,
        COUNT(DISTINCT dt.id) as test_count,
        pc.name as parent_name
      FROM test_categories c
      LEFT JOIN diagnostic_tests dt ON c.id = dt.category_id AND dt.is_active = TRUE AND dt.hospital_id = ?
      LEFT JOIN test_categories pc ON c.parent_id = pc.id
      WHERE c.hospital_id = ? AND c.is_active = TRUE
      GROUP BY c.id
      ORDER BY c.level, c.display_order, c.name
    `, [hospitalId, hospitalId]);

    const tree = buildCategoryTree(categories);

    res.json({
      success: true,
      data: tree
    });
  } catch (error) {
    console.error('Get category tree error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch category tree'
    });
  }
};

// Get Subcategories
exports.getSubcategories = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const { parentId } = req.params;
    
    const [subcategories] = await db.query(`
      SELECT 
        c.*,
        COUNT(DISTINCT dt.id) as test_count
      FROM test_categories c
      LEFT JOIN diagnostic_tests dt ON c.id = dt.category_id AND dt.is_active = TRUE AND dt.hospital_id = ?
      WHERE c.parent_id = ? AND c.hospital_id = ? AND c.is_active = TRUE
      GROUP BY c.id
      ORDER BY c.display_order, c.name
    `, [hospitalId, parentId, hospitalId]);

    res.json({
      success: true,
      count: subcategories.length,
      data: subcategories
    });
  } catch (error) {
    console.error('Get subcategories error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch subcategories'
    });
  }
};

// Update Category
exports.updateTestCategory = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const { name, description, icon, parent_id, display_order } = req.body;
    const categoryId = req.params.id;
    
    // Verify category belongs to hospital
    const [existing] = await db.query(
      'SELECT id FROM test_categories WHERE id = ? AND hospital_id = ?',
      [categoryId, hospitalId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found or access denied'
      });
    }
    
    // Check if moving to new parent
    if (parent_id !== undefined) {
      // Prevent moving to self
      if (parseInt(parent_id) === parseInt(categoryId)) {
        return res.status(400).json({
          success: false,
          message: 'Cannot set category as its own parent'
        });
      }
      
      // Prevent circular reference
      if (parent_id) {
        const [check] = await db.query(
          'SELECT path FROM test_categories WHERE id = ? AND hospital_id = ?',
          [parent_id, hospitalId]
        );
        
        if (check.length > 0 && check[0].path && check[0].path.includes(`/${categoryId}`)) {
          return res.status(400).json({
            success: false,
            message: 'Cannot move category to its own subcategory (circular reference)'
          });
        }
      }
      
      // Recalculate level and path
      let level = 0;
      let path = '';
      
      if (parent_id) {
        const [parents] = await db.query(
          'SELECT level, path FROM test_categories WHERE id = ? AND hospital_id = ?',
          [parent_id, hospitalId]
        );
        
        if (parents.length > 0) {
          level = parents[0].level + 1;
          
          if (level > 2) {
            return res.status(400).json({
              success: false,
              message: 'Maximum category depth (3 levels) exceeded'
            });
          }
          
          path = parents[0].path ? `${parents[0].path}/${parent_id}` : `${parent_id}`;
        }
        
        // Update new parent to mark it has children
        await db.query(
          'UPDATE test_categories SET has_children = TRUE WHERE id = ? AND hospital_id = ?',
          [parent_id, hospitalId]
        );
      }
      
      // Check old parent and update has_children if necessary
      const [oldParent] = await db.query(
        'SELECT parent_id FROM test_categories WHERE id = ? AND hospital_id = ?',
        [categoryId, hospitalId]
      );
      
      if (oldParent.length > 0 && oldParent[0].parent_id) {
        const [siblings] = await db.query(
          'SELECT COUNT(*) as count FROM test_categories WHERE parent_id = ? AND hospital_id = ? AND id != ?',
          [oldParent[0].parent_id, hospitalId, categoryId]
        );
        
        if (siblings[0].count === 0) {
          await db.query(
            'UPDATE test_categories SET has_children = FALSE WHERE id = ? AND hospital_id = ?',
            [oldParent[0].parent_id, hospitalId]
          );
        }
      }
      
      await db.query(
        `UPDATE test_categories 
         SET name = ?, description = ?, icon = ?, parent_id = ?, 
             level = ?, path = ?, display_order = ?
         WHERE id = ? AND hospital_id = ?`,
        [name, description, icon, parent_id || null, level, path, display_order || 0, categoryId, hospitalId]
      );
    } else {
      await db.query(
        `UPDATE test_categories 
         SET name = ?, description = ?, icon = ?, display_order = ?
         WHERE id = ? AND hospital_id = ?`,
        [name, description, icon, display_order || 0, categoryId, hospitalId]
      );
    }

    res.json({ success: true, message: 'Category updated successfully' });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update category',
      error: error.message 
    });
  }
};

// Delete Category
exports.deleteTestCategory = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const categoryId = req.params.id;
    
    // Verify category belongs to hospital
    const [existing] = await db.query(
      'SELECT id FROM test_categories WHERE id = ? AND hospital_id = ?',
      [categoryId, hospitalId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found or access denied'
      });
    }
    
    // Check if has children
    const [children] = await db.query(
      'SELECT COUNT(*) as count FROM test_categories WHERE parent_id = ? AND hospital_id = ?',
      [categoryId, hospitalId]
    );
    
    if (children[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category with ${children[0].count} subcategories. Delete or move subcategories first.`
      });
    }
    
    // Check if has tests
    const [tests] = await db.query(
      'SELECT COUNT(*) as count FROM diagnostic_tests WHERE category_id = ? AND hospital_id = ?',
      [categoryId, hospitalId]
    );
    
    if (tests[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category with ${tests[0].count} test(s). Move or delete tests first.`
      });
    }
    
    // Get parent to update has_children
    const [category] = await db.query(
      'SELECT parent_id FROM test_categories WHERE id = ? AND hospital_id = ?',
      [categoryId, hospitalId]
    );
    
    await db.query('DELETE FROM test_categories WHERE id = ? AND hospital_id = ?', [categoryId, hospitalId]);
    
    // Update parent's has_children if no more siblings
    if (category.length > 0 && category[0].parent_id) {
      const [siblings] = await db.query(
        'SELECT COUNT(*) as count FROM test_categories WHERE parent_id = ? AND hospital_id = ?',
        [category[0].parent_id, hospitalId]
      );
      
      if (siblings[0].count === 0) {
        await db.query(
          'UPDATE test_categories SET has_children = FALSE WHERE id = ? AND hospital_id = ?',
          [category[0].parent_id, hospitalId]
        );
      }
    }
    
    res.json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete category' 
    });
  }
};

// ==================== LOCATIONS ====================

exports.createLabLocation = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const { name, address, city, state, pincode, phone, email, working_hours } = req.body;
    
    if (!name || !address || !city || !state) {
      return res.status(400).json({
        success: false,
        message: 'Name, address, city, and state are required'
      });
    }
    
    const [result] = await db.query(
      `INSERT INTO lab_locations (hospital_id, name, address, city, state, pincode, phone, email, working_hours)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [hospitalId, name, address, city, state, pincode, phone, email, working_hours]
    );

    res.status(201).json({
      success: true,
      message: 'Lab location created successfully',
      data: { id: result.insertId, name }
    });
  } catch (error) {
    console.error('Create location error:', error);
    res.status(500).json({ success: false, message: 'Failed to create location' });
  }
};

exports.getAllLocations = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    
    const [locations] = await db.query(`
      SELECT * FROM lab_locations WHERE hospital_id = ? AND is_active = TRUE ORDER BY name
    `, [hospitalId]);

    res.json({ success: true, count: locations.length, data: locations });
  } catch (error) {
    console.error('Get locations error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch locations' });
  }
};

exports.updateLabLocation = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const locationId = req.params.id;
    const { name, address, city, state, pincode, phone, email, working_hours, is_active } = req.body;
    
    // Verify location belongs to hospital
    const [existing] = await db.query(
      'SELECT id FROM lab_locations WHERE id = ? AND hospital_id = ?',
      [locationId, hospitalId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Location not found or access denied'
      });
    }
    
    await db.query(
      `UPDATE lab_locations 
       SET name = ?, address = ?, city = ?, state = ?, pincode = ?, 
           phone = ?, email = ?, working_hours = ?, is_active = ?
       WHERE id = ? AND hospital_id = ?`,
      [name, address, city, state, pincode, phone, email, working_hours, is_active !== false, locationId, hospitalId]
    );

    res.json({ success: true, message: 'Location updated successfully' });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({ success: false, message: 'Failed to update location' });
  }
};

exports.deleteLabLocation = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const locationId = req.params.id;
    
    // Verify location belongs to hospital
    const [existing] = await db.query(
      'SELECT id FROM lab_locations WHERE id = ? AND hospital_id = ?',
      [locationId, hospitalId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Location not found or access denied'
      });
    }
    
    await db.query('DELETE FROM lab_locations WHERE id = ? AND hospital_id = ?', [locationId, hospitalId]);
    res.json({ success: true, message: 'Location deleted successfully' });
  } catch (error) {
    console.error('Delete location error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete location' });
  }
};

// ==================== TEST PARAMETERS ====================

exports.createTestParameter = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const testId = req.params.testId;
    
    // Verify test belongs to hospital
    const [existing] = await db.query(
      'SELECT id FROM diagnostic_tests WHERE id = ? AND hospital_id = ?',
      [testId, hospitalId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test not found or access denied'
      });
    }
    
    const {
      parameter_name, parameter_code, unit,
      normal_range_min, normal_range_max, normal_range_text,
      male_range_min, male_range_max,
      female_range_min, female_range_max,
      description, sequence_order, is_critical
    } = req.body;

    const [result] = await db.query(
      `INSERT INTO test_parameters (
        test_id, parameter_name, parameter_code, unit,
        normal_range_min, normal_range_max, normal_range_text,
        male_range_min, male_range_max,
        female_range_min, female_range_max,
        description, sequence_order, is_critical
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        testId, parameter_name, parameter_code, unit,
        normal_range_min, normal_range_max, normal_range_text,
        male_range_min, male_range_max,
        female_range_min, female_range_max,
        description, sequence_order || 0, is_critical || false
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Test parameter created successfully',
      data: { id: result.insertId, parameter_name }
    });
  } catch (error) {
    console.error('Create parameter error:', error);
    res.status(500).json({ success: false, message: 'Failed to create parameter' });
  }
};

exports.getTestParameters = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const testId = req.params.testId;
    
    // Verify test belongs to hospital
    const [existing] = await db.query(
      'SELECT id FROM diagnostic_tests WHERE id = ? AND hospital_id = ?',
      [testId, hospitalId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test not found or access denied'
      });
    }
    
    const [parameters] = await db.query(
      'SELECT * FROM test_parameters WHERE test_id = ? ORDER BY sequence_order',
      [testId]
    );

    res.json({ success: true, count: parameters.length, data: parameters });
  } catch (error) {
    console.error('Get parameters error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch parameters' });
  }
};

exports.updateTestParameter = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const parameterId = req.params.id;
    
    // Verify parameter belongs to hospital's test
    const [existing] = await db.query(
      `SELECT tp.id FROM test_parameters tp
       JOIN diagnostic_tests dt ON tp.test_id = dt.id
       WHERE tp.id = ? AND dt.hospital_id = ?`,
      [parameterId, hospitalId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Parameter not found or access denied'
      });
    }
    
    const {
      parameter_name, parameter_code, unit,
      normal_range_min, normal_range_max, normal_range_text,
      male_range_min, male_range_max,
      female_range_min, female_range_max,
      description, sequence_order, is_critical
    } = req.body;

    await db.query(
      `UPDATE test_parameters 
       SET parameter_name = ?, parameter_code = ?, unit = ?,
           normal_range_min = ?, normal_range_max = ?, normal_range_text = ?,
           male_range_min = ?, male_range_max = ?,
           female_range_min = ?, female_range_max = ?,
           description = ?, sequence_order = ?, is_critical = ?
       WHERE id = ?`,
      [
        parameter_name, parameter_code, unit,
        normal_range_min, normal_range_max, normal_range_text,
        male_range_min, male_range_max,
        female_range_min, female_range_max,
        description, sequence_order, is_critical,
        parameterId
      ]
    );

    res.json({ success: true, message: 'Parameter updated successfully' });
  } catch (error) {
    console.error('Update parameter error:', error);
    res.status(500).json({ success: false, message: 'Failed to update parameter' });
  }
};

exports.deleteTestParameter = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const parameterId = req.params.id;
    
    // Verify parameter belongs to hospital's test
    const [existing] = await db.query(
      `SELECT tp.id FROM test_parameters tp
       JOIN diagnostic_tests dt ON tp.test_id = dt.id
       WHERE tp.id = ? AND dt.hospital_id = ?`,
      [parameterId, hospitalId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Parameter not found or access denied'
      });
    }
    
    await db.query('DELETE FROM test_parameters WHERE id = ?', [parameterId]);

    res.json({ success: true, message: 'Parameter deleted successfully' });
  } catch (error) {
    console.error('Delete parameter error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete parameter' });
  }
};
