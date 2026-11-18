import { runQuery, getAll, getOne, saveDb } from '../config/database.js';
import bcrypt from 'bcryptjs';
import { broadcastSSE } from './approvalController.js';

export function ensureViewerCredentials(employeeId) {
  if (!employeeId) return;
  try {
    const emp = getOne('SELECT id, name, email, phone, user_id FROM employees WHERE id = ?', [employeeId]);
    if (!emp || !emp.email) return;

    const email = emp.email.trim().toLowerCase();
    // Default password is phone number, or '9999999999' if empty
    const phone = emp.phone ? emp.phone.trim().replace(/\s+/g, '') : '';
    const password = phone || '9999999999';
    const salt = bcrypt.genSaltSync(12);
    const passwordHash = bcrypt.hashSync(password, salt);

    let userId = emp.user_id;
    if (userId) {
      runQuery(
        'UPDATE users SET email = ?, role = "employee", full_name = ? WHERE id = ?',
        [email, emp.name, userId]
      );
    } else {
      const existingUser = getOne('SELECT id, email, role FROM users WHERE LOWER(email) = ?', [email]);
      if (existingUser) {
        userId = existingUser.id;
        runQuery(
          'UPDATE users SET role = "employee", full_name = ? WHERE id = ?',
          [emp.name, userId]
        );
      } else {
        const result = runQuery(
          'INSERT INTO users (email, password_hash, password_plain, role, full_name) VALUES (?, ?, ?, "employee", ?)',
          [email, passwordHash, password, emp.name]
        );
        userId = result.lastInsertRowid;
      }
      runQuery('UPDATE employees SET user_id = ? WHERE id = ?', [userId, emp.id]);
    }
  } catch (err) {
    console.error('Failed to ensure viewer credentials for employee:', employeeId, err);
  }
}

/** Whitelist of sortable columns to prevent SQL injection */
const ALLOWED_SORT_FIELDS = [
  'asset_id', 'asset_name', 'purchase_date', 'purchase_cost',
  'health_score', 'status', 'created_at'
];

/**
 * Get paginated list of assets with filtering and sorting
 */
export async function getAssets(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const { 
      search, status, category_id, department_id, room, os, cpu_make, assigned_to,
      brand, model, ram, storage, health_score, purchase_year, processor
    } = req.query;
    let sort = req.query.sort || 'created_at';
    let order = (req.query.order || 'DESC').toUpperCase();

    // Validate sort field
    if (!ALLOWED_SORT_FIELDS.includes(sort)) {
      sort = 'created_at';
    }

    // Validate order direction
    if (order !== 'ASC' && order !== 'DESC') {
      order = 'DESC';
    }

    // Build WHERE clause dynamically
    const conditions = [];
    const params = [];

    if (req.user.role === 'viewer') {
      const employee = getOne('SELECT id FROM employees WHERE user_id = ? OR email = ?', [req.user.id, req.user.email]);
      if (employee) {
        conditions.push('a.assigned_to = ?');
        params.push(employee.id);
      } else {
        conditions.push('a.assigned_to = -1');
      }
    }

    if (search) {
      const searchPattern = `%${search}%`;
      conditions.push(
        '(a.asset_id LIKE ? OR a.asset_name LIKE ? OR a.serial_number LIKE ? OR a.brand LIKE ? OR a.model LIKE ?)'
      );
      params.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
    }

    if (status) {
      conditions.push('a.status = ?');
      params.push(status);
    }

    if (category_id) {
      conditions.push('a.category_id = ?');
      params.push(category_id);
    }

    if (department_id) {
      conditions.push('a.department_id = ?');
      params.push(department_id);
    }

    if (room) {
      conditions.push('a.room_number = ?');
      params.push(room);
    }

    if (os) {
      conditions.push('a.operating_system = ?');
      params.push(os);
    }

    if (cpu_make) {
      conditions.push('a.processor LIKE ?');
      params.push(`%${cpu_make}%`);
    }

    if (processor) {
      conditions.push('a.processor LIKE ?');
      params.push(`%${processor}%`);
    }

    if (assigned_to) {
      conditions.push('e.name LIKE ?');
      params.push(`%${assigned_to}%`);
    }

    if (brand) {
      conditions.push('a.brand = ?');
      params.push(brand);
    }

    if (model) {
      conditions.push('a.model LIKE ?');
      params.push(`%${model}%`);
    }

    if (ram) {
      conditions.push('a.ram = ?');
      params.push(ram);
    }

    if (storage) {
      conditions.push('a.storage = ?');
      params.push(storage);
    }

    if (health_score) {
      conditions.push('a.health_score >= ?');
      params.push(parseInt(health_score));
    }

    if (purchase_year) {
      conditions.push("strftime('%Y', a.purchase_date) = ?");
      params.push(purchase_year);
    }

    const whereClause = conditions.length > 0
      ? ' WHERE ' + conditions.join(' AND ')
      : '';

    // Get total count (joining employees to allow filtering by assigned employee name)
    const countResult = getOne(
      'SELECT COUNT(*) as count FROM assets a LEFT JOIN employees e ON a.assigned_to = e.id' + whereClause,
      params
    );
    const total = countResult ? countResult.count : 0;
    const totalPages = Math.ceil(total / limit);
    const offset = (page - 1) * limit;

    // Get assets with JOINs
    const assets = getAll(
      `SELECT a.*,
              c.name AS category_name,
              d.name AS department_name,
              e.name AS assigned_to_name,
              e.designation AS designation
       FROM assets a
       LEFT JOIN categories c ON a.category_id = c.id
       LEFT JOIN departments d ON a.department_id = d.id
       LEFT JOIN employees e ON a.assigned_to = e.id
       ${whereClause}
       ORDER BY a.${sort} ${order}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return res.status(200).json({
      success: true,
      data: assets,
      message: 'Assets retrieved successfully',
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    });
  } catch (error) {
    console.error('Get assets error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error while retrieving assets'
    });
  }
}

/**
 * Get a single asset by ID
 */
export async function getAsset(req, res) {
  try {
    const { id } = req.params;

    const asset = getOne(
      `SELECT a.*,
              c.name AS category_name,
              d.name AS department_name,
              e.name AS assigned_to_name
       FROM assets a
       LEFT JOIN categories c ON a.category_id = c.id
       LEFT JOIN departments d ON a.department_id = d.id
       LEFT JOIN employees e ON a.assigned_to = e.id
       WHERE a.id = ?`,
      [id]
    );

    if (!asset) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Asset not found'
      });
    }

    // RLS: Viewers can only view their own assigned assets
    if (req.user.role === 'viewer') {
      const employee = getOne('SELECT id FROM employees WHERE user_id = ? OR email = ?', [req.user.id, req.user.email]);
      if (!employee || asset.assigned_to !== employee.id) {
        return res.status(403).json({
          success: false,
          data: null,
          message: 'Access denied: You are not assigned to this asset'
        });
      }
    }

    return res.status(200).json({
      success: true,
      data: asset,
      message: 'Asset retrieved successfully'
    });
  } catch (error) {
    console.error('Get asset error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error while retrieving asset'
    });
  }
}

/**
 * Create a new asset
 */
export async function createAsset(req, res) {
  if (req.user.role !== 'admin' && req.user.role !== 'manager') {
    return res.status(403).json({
      success: false,
      data: null,
      message: 'Access denied: Asset creation is restricted to administrators and managers'
    });
  }

  if (req.user.role === 'manager') {
    try {
      const payload = JSON.stringify(req.body);
      const result = runQuery(
        `INSERT INTO approvals (request_type, requested_by, requested_by_name, role, payload, status)
         VALUES ('new_asset', ?, ?, ?, ?, 'pending')`,
        [req.user.id, req.user.full_name, req.user.role, payload]
      );
      saveDb();

      const pendingCountRow = getOne('SELECT COUNT(*) as count FROM approvals WHERE status = "pending"');
      try {
        broadcastSSE({ type: 'create', pendingCount: pendingCountRow ? pendingCountRow.count : 0 });
      } catch (sseErr) {
        console.error('SSE broadcast error:', sseErr);
      }

      return res.status(202).json({
        success: true,
        message: 'Asset addition request submitted for administrative approval'
      });
    } catch (err) {
      console.error('Submit asset approval error:', err);
      return res.status(500).json({
        success: false,
        message: 'Failed to submit asset addition request'
      });
    }
  }

  try {
    const {
      asset_id, asset_name, name, serial_number, brand, model,
      category_id, department_id, assigned_to, status,
      purchase_date, purchase_cost, warranty_expiry,
      health_score, location, notes, remarks,
      last_maintenance, next_maintenance,
      subcategory, mac_address, ip_address, operating_system, os,
      ram, storage, processor, invoice_number, invoice, vendor,
      building, floor, room_number, installation_date, photo_url,
      printer, scanner, ups, expected_life_years,
      assign_now, assigned_to_name, assigned_to_email, assigned_to_mobile
    } = req.body;

    const finalAssetName = asset_name || name;
    if (!finalAssetName) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Asset name is required'
      });
    }

    let finalAssetId = asset_id;
    if (!finalAssetId) {
      const year = new Date().getFullYear();
      const code = brand ? brand.substring(0,3).toUpperCase() : 'AST';
      const randVal = Math.floor(1000 + Math.random() * 9000);
      finalAssetId = `AAI/${code}/${year}/${randVal}`;
    }

    // Check for duplicate asset_id
    const existing = getOne('SELECT id FROM assets WHERE asset_id = ?', [finalAssetId]);
    if (existing) {
      return res.status(409).json({
        success: false,
        data: null,
        message: 'An asset with this asset_id already exists'
      });
    }

    const finalOS = operating_system || os || null;
    const finalInvoice = invoice_number || invoice || null;
    const finalRemarks = remarks || notes || null;
    const finalHealth = health_score !== undefined ? health_score : 100;
    const finalExpectedLife = expected_life_years || 5;

    let finalAssignedTo = assigned_to || null;
    let finalStatus = status || 'available';

    if (assign_now && assigned_to_email) {
      const email = assigned_to_email.trim().toLowerCase();
      let emp = getOne('SELECT id, phone FROM employees WHERE LOWER(email) = ?', [email]);
      if (emp) {
        finalAssignedTo = emp.id;
        const cleanExistingPhone = emp.phone ? emp.phone.trim().replace(/\s+/g, '') : '';
        const cleanNewPhone = assigned_to_mobile ? assigned_to_mobile.trim().replace(/\s+/g, '') : '';
        if (cleanExistingPhone !== cleanNewPhone) {
          runQuery('UPDATE employees SET phone = ?, updated_at = datetime(\'now\') WHERE id = ?', [assigned_to_mobile, emp.id]);
        }
      } else {
        const empSeq = 'EMP-' + Math.floor(10000 + Math.random() * 90000);
        runQuery(
          `INSERT INTO employees (employee_id, name, email, phone, designation, department_id, room_number, floor, building, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
          [empSeq, assigned_to_name.trim(), email, assigned_to_mobile, 'Staff', department_id || null, room_number || null, floor || null, building || null]
        );
        const newEmp = getOne('SELECT id FROM employees WHERE employee_id = ?', [empSeq]);
        finalAssignedTo = newEmp ? newEmp.id : null;
      }
      finalStatus = 'assigned';
    }

    runQuery(
      `INSERT INTO assets (
        asset_id, asset_name, category_id, subcategory, brand, model,
        serial_number, mac_address, ip_address, operating_system, ram, storage, processor,
        purchase_date, purchase_cost, invoice_number, vendor, warranty_expiry,
        expected_life_years, health_score, status, assigned_to, department_id,
        room_number, floor, building, installation_date, last_maintenance, next_maintenance,
        photo_url, remarks, printer, scanner, ups, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
      [
        finalAssetId, finalAssetName, category_id || null, subcategory || null, brand || null, model || null,
        serial_number || null, mac_address || null, ip_address || null, finalOS, ram || null, storage || null, processor || null,
        purchase_date || null, purchase_cost || null, finalInvoice, vendor || null, warranty_expiry || null,
        finalExpectedLife, finalHealth, finalStatus, finalAssignedTo, department_id || null,
        room_number || null, floor || null, building || null, installation_date || null, last_maintenance || null, next_maintenance || null,
        photo_url || null, finalRemarks, printer || null, scanner || null, ups || null
      ]
    );

    // Get created asset
    const createdAsset = getOne('SELECT * FROM assets WHERE asset_id = ?', [finalAssetId]);

    // Create history entry
    runQuery(
      `INSERT INTO asset_history (
        asset_id, event_type, description, performed_by, created_at
      ) VALUES (?, 'purchased', 'Asset added to inventory', ?, datetime('now'))`,
      [createdAsset.id, req.user.id]
    );

    // Auto-generate credentials if assigned
    if (finalAssignedTo) {
      ensureViewerCredentials(finalAssignedTo);
    }

    saveDb();

    return res.status(201).json({
      success: true,
      data: createdAsset,
      message: 'Asset created successfully'
    });
  } catch (error) {
    console.error('Create asset error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error while creating asset'
    });
  }
}

/**
 * Update an existing asset
 */
export async function updateAsset(req, res) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      data: null,
      message: 'Access denied: Direct modification is restricted to administrators'
    });
  }
  try {
    const { id } = req.params;

    // Check asset exists
    const existingAsset = getOne('SELECT * FROM assets WHERE id = ?', [id]);
    if (!existingAsset) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Asset not found'
      });
    }

    // Build dynamic SET clause from provided fields
    const allowedFields = [
      'asset_id', 'asset_name', 'category_id', 'subcategory', 'brand', 'model',
      'serial_number', 'mac_address', 'ip_address', 'operating_system', 'ram', 'storage', 'processor',
      'purchase_date', 'purchase_cost', 'invoice_number', 'vendor', 'warranty_expiry',
      'expected_life_years', 'health_score', 'status', 'assigned_to', 'department_id',
      'room_number', 'floor', 'building', 'installation_date', 'last_maintenance', 'next_maintenance',
      'photo_url', 'remarks', 'printer', 'scanner', 'ups'
    ];

    const setClauses = [];
    const setParams = [];

    const body = { ...req.body };
    if (body.name !== undefined && body.asset_name === undefined) {
      body.asset_name = body.name;
    }
    if (body.os !== undefined && body.operating_system === undefined) {
      body.operating_system = body.os;
    }
    if (body.invoice !== undefined && body.invoice_number === undefined) {
      body.invoice_number = body.invoice;
    }
    if (body.notes !== undefined && body.remarks === undefined) {
      body.remarks = body.notes;
    }

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        setClauses.push(`${field} = ?`);
        setParams.push(body[field]);
      }
    }

    if (setClauses.length === 0) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'No fields provided to update'
      });
    }

    // Always update updated_at
    setClauses.push("updated_at = datetime('now')");
    setParams.push(id);

    runQuery(
      `UPDATE assets SET ${setClauses.join(', ')} WHERE id = ?`,
      setParams
    );

    if (body.assigned_to) {
      ensureViewerCredentials(body.assigned_to);
    }

    // Create history entry
    runQuery(
      `INSERT INTO asset_history (
        asset_id, event_type, description, performed_by, created_at
      ) VALUES (?, 'updated', 'Asset details updated', ?, datetime('now'))`,
      [id, req.user.id]
    );

    saveDb();

    // Get updated asset
    const updatedAsset = getOne(
      `SELECT a.*,
              c.name AS category_name,
              d.name AS department_name,
              e.name AS assigned_to_name
       FROM assets a
       LEFT JOIN categories c ON a.category_id = c.id
       LEFT JOIN departments d ON a.department_id = d.id
       LEFT JOIN employees e ON a.assigned_to = e.id
       WHERE a.id = ?`,
      [id]
    );

    return res.status(200).json({
      success: true,
      data: updatedAsset,
      message: 'Asset updated successfully'
    });
  } catch (error) {
    console.error('Update asset error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error while updating asset'
    });
  }
}

/**
 * Soft-delete (dispose) an asset
 */
export async function deleteAsset(req, res) {
  try {
    const { id } = req.params;

    // Check asset exists
    const asset = getOne('SELECT * FROM assets WHERE id = ?', [id]);
    if (!asset) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Asset not found'
      });
    }

    // Soft delete: set status to disposed
    runQuery(
      "UPDATE assets SET status = 'disposed', updated_at = datetime('now') WHERE id = ?",
      [id]
    );

    // Create history entry
    runQuery(
      `INSERT INTO asset_history (
        asset_id, event_type, description, performed_by, created_at
      ) VALUES (?, 'disposed', 'Asset disposed', ?, datetime('now'))`,
      [id, req.user.id]
    );

    saveDb();

    return res.status(200).json({
      success: true,
      data: null,
      message: 'Asset disposed successfully'
    });
  } catch (error) {
    console.error('Delete asset error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error while disposing asset'
    });
  }
}

/**
 * Delete all assets (Admins only)
 */
export async function deleteAllAssets(req, res) {
  try {
    runQuery('DELETE FROM assets');
    runQuery('DELETE FROM asset_history');
    runQuery('DELETE FROM maintenance_records');
    saveDb();

    return res.status(200).json({
      success: true,
      message: 'All asset records have been successfully deleted.'
    });
  } catch (error) {
    console.error('Delete all assets error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete all assets'
    });
  }
}

/**
 * Get history for a specific asset
 */
export async function getAssetHistory(req, res) {
  try {
    const { id } = req.params;

    const history = getAll(
      `SELECT ah.*,
              u.full_name AS performed_by_name,
              fe.name AS from_employee_name,
              te.name AS to_employee_name
       FROM asset_history ah
       LEFT JOIN users u ON ah.performed_by = u.id
       LEFT JOIN employees fe ON ah.from_employee = fe.id
       LEFT JOIN employees te ON ah.to_employee = te.id
       WHERE ah.asset_id = ?
       ORDER BY ah.created_at DESC`,
      [id]
    );

    return res.status(200).json({
      success: true,
      data: history,
      message: 'Asset history retrieved successfully'
    });
  } catch (error) {
    console.error('Get asset history error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error while retrieving asset history'
    });
  }
}

/**
 * Assign an asset to an employee
 */
export async function assignAsset(req, res) {
  try {
    const { id } = req.params;
    const { employee_id } = req.body;

    if (!employee_id) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'employee_id is required'
      });
    }

    // Check asset exists
    const asset = getOne('SELECT * FROM assets WHERE id = ?', [id]);
    if (!asset) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Asset not found'
      });
    }

    // Check employee exists
    const employee = getOne('SELECT * FROM employees WHERE id = ?', [employee_id]);
    if (!employee) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Employee not found'
      });
    }

    // Get previous assigned employee (if any)
    const previousAssignedTo = asset.assigned_to || null;

    // Update asset
    runQuery(
      `UPDATE assets
       SET assigned_to = ?, status = 'assigned', department_id = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [employee_id, employee.department_id, id]
    );

    // Create history entry
    runQuery(
      `INSERT INTO asset_history (
        asset_id, event_type, description, from_employee, to_employee, performed_by, created_at
      ) VALUES (?, 'assigned', 'Asset assigned to employee', ?, ?, ?, datetime('now'))`,
      [id, previousAssignedTo, employee_id, req.user.id]
    );

    saveDb();

    // Get updated asset with joins
    const updatedAsset = getOne(
      `SELECT a.*,
              c.name AS category_name,
              d.name AS department_name,
              e.name AS assigned_to_name
       FROM assets a
       LEFT JOIN categories c ON a.category_id = c.id
       LEFT JOIN departments d ON a.department_id = d.id
       LEFT JOIN employees e ON a.assigned_to = e.id
       WHERE a.id = ?`,
      [id]
    );

    return res.status(200).json({
      success: true,
      data: updatedAsset,
      message: 'Asset assigned successfully'
    });
  } catch (error) {
    console.error('Assign asset error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error while assigning asset'
    });
  }
}

/**
 * Unassign an asset from its current employee
 */
export async function unassignAsset(req, res) {
  try {
    const { id } = req.params;

    // Check asset exists
    const asset = getOne('SELECT * FROM assets WHERE id = ?', [id]);
    if (!asset) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Asset not found'
      });
    }

    // Get current assigned employee for history
    const previousAssignedTo = asset.assigned_to || null;

    // Update asset
    runQuery(
      "UPDATE assets SET assigned_to = NULL, status = 'available', updated_at = datetime('now') WHERE id = ?",
      [id]
    );

    // Create history entry
    runQuery(
      `INSERT INTO asset_history (
        asset_id, event_type, description, from_employee, performed_by, created_at
      ) VALUES (?, 'unassigned', 'Asset unassigned from employee', ?, ?, datetime('now'))`,
      [id, previousAssignedTo, req.user.id]
    );

    saveDb();

    return res.status(200).json({
      success: true,
      data: null,
      message: 'Asset unassigned successfully'
    });
  } catch (error) {
    console.error('Unassign asset error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error while unassigning asset'
    });
  }
}

/**
 * Log a maintenance record for an asset
 */
export async function logMaintenance(req, res) {
  try {
    const { id } = req.params;
    const {
      maintenance_type, description, cost,
      performed_by_vendor, scheduled_date, completed_date,
      next_maintenance_date, notes
    } = req.body;

    // Check asset exists
    const asset = getOne('SELECT * FROM assets WHERE id = ?', [id]);
    if (!asset) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Asset not found'
      });
    }

    // Insert maintenance record
    runQuery(
      `INSERT INTO maintenance_records (
        asset_id, maintenance_type, description, cost,
        performed_by_vendor, scheduled_date, completed_date,
        notes, created_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
      [
        id, maintenance_type || 'general', description || null, cost || null,
        performed_by_vendor || null, scheduled_date || null, completed_date || null,
        notes || null, req.user.id
      ]
    );

    // Create asset history entry
    runQuery(
      `INSERT INTO asset_history (
        asset_id, event_type, description, performed_by, created_at
      ) VALUES (?, 'maintenance', ?, ?, datetime('now'))`,
      [id, description || 'Maintenance performed', req.user.id]
    );

    // Update asset maintenance dates
    const updateFields = [];
    const updateParams = [];

    if (completed_date) {
      updateFields.push('last_maintenance = ?');
      updateParams.push(completed_date);
    } else {
      updateFields.push("last_maintenance = datetime('now')");
    }

    if (next_maintenance_date) {
      updateFields.push('next_maintenance = ?');
      updateParams.push(next_maintenance_date);
    }

    updateFields.push("updated_at = datetime('now')");
    updateParams.push(id);

    runQuery(
      `UPDATE assets SET ${updateFields.join(', ')} WHERE id = ?`,
      updateParams
    );

    saveDb();

    // Get created maintenance record
    const record = getOne(
      'SELECT * FROM maintenance_records WHERE asset_id = ? ORDER BY created_at DESC LIMIT 1',
      [id]
    );

    return res.status(201).json({
      success: true,
      data: record,
      message: 'Maintenance record created successfully'
    });
  } catch (error) {
    console.error('Log maintenance error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error while logging maintenance'
    });
  }
}

/**
 * Get asset statistics / dashboard overview
 */
export async function getAssetStats(req, res) {
  try {
    // Count by status
    const statusCounts = {};
    const statuses = ['assigned', 'available', 'under_repair', 'disposed', 'in_storage'];

    for (const s of statuses) {
      const result = getOne(
        'SELECT COUNT(*) as count FROM assets WHERE status = ?',
        [s]
      );
      statusCounts[s] = result ? result.count : 0;
    }

    // Total assets
    const totalResult = getOne('SELECT COUNT(*) as count FROM assets');
    const totalAssets = totalResult ? totalResult.count : 0;

    // Total value
    const valueResult = getOne('SELECT SUM(purchase_cost) as total_value FROM assets');
    const totalValue = valueResult ? valueResult.total_value || 0 : 0;

    // Warranty expiring in 30 days
    const warrantyResult = getOne(
      `SELECT COUNT(*) as count FROM assets
       WHERE warranty_expiry IS NOT NULL
         AND warranty_expiry >= date('now')
         AND warranty_expiry <= date('now', '+30 days')`
    );
    const warrantyExpiringSoon = warrantyResult ? warrantyResult.count : 0;

    // Average health score
    const healthResult = getOne(
      'SELECT AVG(health_score) as avg_health FROM assets WHERE health_score IS NOT NULL'
    );
    const averageHealthScore = healthResult
      ? Math.round((healthResult.avg_health || 0) * 100) / 100
      : 0;

    return res.status(200).json({
      success: true,
      data: {
        totalAssets,
        totalValue,
        averageHealthScore,
        warrantyExpiringSoon,
        byStatus: statusCounts
      },
      message: 'Asset statistics retrieved successfully'
    });
  } catch (error) {
    console.error('Get asset stats error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error while retrieving asset statistics'
    });
  }
}

/**
 * Batch import multi-sheet Excel data with dynamic classification
 */
export function executeImportBatch(sheets, userId) {
  const sheetsProcessed = [];
  let rowsRead = 0;
  let assetsCreated = 0;
  let employeesCreated = 0;
  let rowsSkipped = 0;
  let duplicatesCount = 0;
  const warnings = [];
  const errors = [];

  // Pre-load default department "IT Department"
  let defaultDept = getOne('SELECT id FROM departments WHERE name = ?', ['IT Department']);
  if (!defaultDept) {
    runQuery('INSERT INTO departments (name) VALUES (?)', ['IT Department']);
    defaultDept = getOne('SELECT id FROM departments WHERE name = ?', ['IT Department']);
  }
  const defaultDeptId = defaultDept ? defaultDept.id : 1;

  for (const sheet of sheets) {
    const sheetName = sheet.name;
    const data = sheet.data;
    if (!data || !Array.isArray(data) || data.length === 0) continue;

    sheetsProcessed.push(sheetName);

    // Classify category by sheet name
    const cleanSheetName = sheetName.toLowerCase();
    let sheetCategoryId = 1; // Default to Desktop
    if (cleanSheetName.includes('pc') || cleanSheetName.includes('desktop') || cleanSheetName.includes('cpu') || cleanSheetName.includes('hp') || cleanSheetName.includes('z640') || cleanSheetName.includes('workstation') || cleanSheetName.includes('rhq')) {
      sheetCategoryId = 1; // Desktop
    } else if (cleanSheetName.includes('mono') || cleanSheetName.includes('printer') || cleanSheetName.includes('mfp') || cleanSheetName.includes('a3') || cleanSheetName.includes('a4') || cleanSheetName.includes('canon')) {
      sheetCategoryId = 3; // Mono Printer
    } else if (cleanSheetName.includes('scanner')) {
      sheetCategoryId = 5; // Scanner
    } else if (cleanSheetName.includes('ups')) {
      sheetCategoryId = 6; // UPS
    }

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      rowsRead++;

      try {
        // Normalize fuzzy keys
        const norm = {};
        Object.keys(row).forEach((key) => {
          const cleanKey = key.trim().toLowerCase().replace(/[\s_\/]/g, '').replace(/\./g, '');
          norm[cleanKey] = row[key];
        });

        // Extract basic fields
        const name = norm.assignedtoname || norm.name || norm.employeename;
        if (!name || typeof name !== 'string' || !name.trim()) {
          rowsSkipped++;
          warnings.push(`Sheet '${sheetName}' Row ${i + 2}: Lacks employee name, skipped.`);
          continue;
        }

        const email = norm.assignedtoemail || norm.email || norm.employeeemail;
        const phone = norm.assignedtomobile || norm.mobile || norm.employeephone || norm.phone;

        const degn = norm.degn || norm.designation || 'Staff';
        const roomno = norm.roomno || norm.roomnumber || 'Main Room';
        const status = norm.status || norm.assetstatus || 'available';

        // Resolve employee profile
        let employee = null;
        if (email) {
          employee = getOne('SELECT id, phone, department_id FROM employees WHERE LOWER(email) = ?', [email.toLowerCase().trim()]);
        } else {
          employee = getOne('SELECT id, phone, department_id FROM employees WHERE LOWER(name) = ?', [name.toLowerCase().trim()]);
        }
        let empId, deptId;

        if (employee) {
          empId = employee.id;
          deptId = employee.department_id;
          // Update details
          runQuery(
            'UPDATE employees SET designation = ?, room_number = ?, phone = COALESCE(phone, ?), updated_at = datetime(\'now\') WHERE id = ?',
            [degn, roomno, phone ? String(phone).trim() : null, empId]
          );
        } else {
          // Create employee
          const empSeq = 'EMP-' + Math.floor(10000 + Math.random() * 90000);
          runQuery(
            'INSERT INTO employees (employee_id, name, email, phone, designation, department_id, room_number, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime(\'now\'), datetime(\'now\'))',
            [empSeq, name.trim(), email ? String(email).trim().toLowerCase() : null, phone ? String(phone).trim() : null, degn, defaultDeptId, roomno]
          );
          const newEmp = getOne('SELECT id, department_id FROM employees WHERE employee_id = ?', [empSeq]);
          empId = newEmp ? newEmp.id : null;
          deptId = defaultDeptId;
          employeesCreated++;
        }

        if (!empId) {
          throw new Error('Failed to resolve employee identity');
        }

        if (empId) {
          ensureViewerCredentials(empId);
        }

        // Asset Extraction Details
        const cpuMake = norm.cpumake;
        const cpuModel = norm.cpumodel;
        const cpuSerial = norm.cpuserialno || norm.cpuserialnumber;
        const window = norm.window || norm.operatingsystem;

        const printerMake = norm.printermake;
        const printerModel = norm.printermodel;
        const printerSerial = norm.printerserialno || norm.printerserialnumber;

        const scannerMake = norm.scannermake;
        const scannerModel = norm.scannermodel;
        const scannerSerial = norm.scannerserialno || norm.scannerserialnumber;

        const upsModel = norm.upsmakemodel || norm.upsmodel;
        const upsSerial = norm.upsserialno || norm.upsserialnumber;

        // 1. Create Desktop Asset
        if (cpuMake || cpuSerial || sheetCategoryId === 1) {
          const serial = cpuSerial || `SN-DK-${Math.floor(100000 + Math.random() * 900000)}`;
          const dup = getOne('SELECT id FROM assets WHERE serial_number = ?', [serial]);
          if (dup) {
            duplicatesCount++;
            warnings.push(`Sheet '${sheetName}' Row ${i + 2}: Desktop serial '${serial}' is already registered.`);
          } else {
            const assetCount = getOne('SELECT COUNT(*) as count FROM assets WHERE category_id = 1');
            const seq = String(assetCount.count + 1).padStart(6, '0');
            const assetId = `AAI-DESK-${seq}`;
            runQuery(
              `INSERT INTO assets (asset_id, asset_name, category_id, subcategory, brand, model, serial_number, operating_system, processor, status, assigned_to, department_id, room_number)
               VALUES (?, ?, 1, 'Desktop PC', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [assetId, `${cpuMake || 'Desktop'} ${cpuModel || ''}`.trim(), cpuMake || 'Generic', cpuModel || 'Model', serial, window || 'Windows 10 Pro', cpuModel || 'Processor', status, empId, deptId, roomno]
            );
            assetsCreated++;
          }
        }

        // 2. Create Printer Asset
        if (printerMake || printerSerial || sheetCategoryId === 3) {
          const serial = printerSerial || `SN-PR-${Math.floor(100000 + Math.random() * 900000)}`;
          const dup = getOne('SELECT id FROM assets WHERE serial_number = ?', [serial]);
          if (dup) {
            duplicatesCount++;
            warnings.push(`Sheet '${sheetName}' Row ${i + 2}: Printer serial '${serial}' is already registered.`);
          } else {
            const assetCount = getOne('SELECT COUNT(*) as count FROM assets WHERE category_id = 3');
            const seq = String(assetCount.count + 1).padStart(6, '0');
            const assetId = `AAI-PRN-${seq}`;
            runQuery(
              `INSERT INTO assets (asset_id, asset_name, category_id, subcategory, brand, model, serial_number, status, assigned_to, department_id, room_number)
               VALUES (?, ?, 3, 'Mono Printer', ?, ?, ?, ?, ?, ?, ?)`,
              [assetId, `${printerMake || 'Printer'} ${printerModel || ''}`.trim(), printerMake || 'Generic', printerModel || 'Model', serial, status, empId, deptId, roomno]
            );
            assetsCreated++;
          }
        }

        // 3. Create Scanner Asset
        if (scannerMake || scannerSerial || sheetCategoryId === 5) {
          const serial = scannerSerial || `SN-SC-${Math.floor(100000 + Math.random() * 900000)}`;
          const dup = getOne('SELECT id FROM assets WHERE serial_number = ?', [serial]);
          if (dup) {
            duplicatesCount++;
            warnings.push(`Sheet '${sheetName}' Row ${i + 2}: Scanner serial '${serial}' is already registered.`);
          } else {
            const assetCount = getOne('SELECT COUNT(*) as count FROM assets WHERE category_id = 5');
            const seq = String(assetCount.count + 1).padStart(6, '0');
            const assetId = `AAI-SCN-${seq}`;
            runQuery(
              `INSERT INTO assets (asset_id, asset_name, category_id, subcategory, brand, model, serial_number, status, assigned_to, department_id, room_number)
               VALUES (?, ?, 5, 'Scanner', ?, ?, ?, ?, ?, ?, ?)`,
              [assetId, `${scannerMake || 'Scanner'} ${scannerModel || ''}`.trim(), scannerMake || 'Generic', scannerModel || 'Model', serial, status, empId, deptId, roomno]
            );
            assetsCreated++;
          }
        }

        // 4. Create UPS Asset
        if (upsModel || upsSerial || sheetCategoryId === 6) {
          const serial = upsSerial || `SN-UP-${Math.floor(100000 + Math.random() * 900000)}`;
          const dup = getOne('SELECT id FROM assets WHERE serial_number = ?', [serial]);
          if (dup) {
            duplicatesCount++;
            warnings.push(`Sheet '${sheetName}' Row ${i + 2}: UPS serial '${serial}' is already registered.`);
          } else {
            const assetCount = getOne('SELECT COUNT(*) as count FROM assets WHERE category_id = 6');
            const seq = String(assetCount.count + 1).padStart(6, '0');
            const assetId = `AAI-UPS-${seq}`;
            runQuery(
              `INSERT INTO assets (asset_id, asset_name, category_id, subcategory, brand, model, serial_number, status, assigned_to, department_id, room_number)
               VALUES (?, ?, 6, 'UPS', 'APC', ?, ?, ?, ?, ?, ?)`,
              [assetId, `UPS ${upsModel || 'APC'}`.trim(), upsModel || 'Model', serial, status, empId, deptId, roomno]
            );
            assetsCreated++;
          }
        }

      } catch (rowErr) {
        errors.push(`Sheet '${sheetName}' Row ${i + 2}: ${rowErr.message}`);
      }
    }
  }

  saveDb();
  return {
    sheetsProcessed,
    rowsRead,
    assetsCreated,
    employeesCreated,
    rowsSkipped,
    duplicates: duplicatesCount,
    warnings,
    errors
  };
}

/**
 * Batch import multi-sheet Excel data with dynamic classification
 */
export async function importBatchAssets(req, res) {
  try {
    const { sheets } = req.body;
    if (!sheets || !Array.isArray(sheets)) {
      return res.status(400).json({ success: false, message: 'Sheets payload is missing or invalid' });
    }

    if (req.user.role === 'manager') {
      const payload = JSON.stringify(sheets);
      const result = runQuery(
        `INSERT INTO approvals (request_type, requested_by, requested_by_name, role, payload, status)
         VALUES ('import_batch', ?, ?, ?, ?, 'pending')`,
        [req.user.id, req.user.full_name, req.user.role, payload]
      );
      saveDb();

      const pendingCountRow = getOne('SELECT COUNT(*) as count FROM approvals WHERE status = "pending"');
      try {
        broadcastSSE({ type: 'create', pendingCount: pendingCountRow ? pendingCountRow.count : 0 });
      } catch (sseErr) {
        console.error('SSE broadcast error:', sseErr);
      }

      return res.status(202).json({
        success: true,
        message: 'Batch import request submitted for administrative approval'
      });
    }

    const summary = executeImportBatch(sheets, req.user.id);
    return res.status(200).json({
      success: true,
      summary
    });

  } catch (error) {
    console.error('Import batch assets error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process spreadsheet batch upload'
    });
  }
}
