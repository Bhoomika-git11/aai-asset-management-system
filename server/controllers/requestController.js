import { runQuery, getAll, getOne, saveDb } from '../config/database.js';

export const getRequests = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const { status, employee_id } = req.query;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (status) {
      whereClause += ' AND r.status = ?';
      params.push(status);
    }

    if (employee_id) {
      whereClause += ' AND r.employee_id = ?';
      params.push(employee_id);
    }

    const countResult = getOne(
      `SELECT COUNT(*) as total FROM requests r ${whereClause}`,
      params
    );
    const total = countResult ? countResult.total : 0;

    const requests = getAll(
      `SELECT r.*, e.name as employee_name, e.employee_id as employee_code
       FROM requests r
       LEFT JOIN employees e ON r.employee_id = e.id
       ${whereClause}
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: {
        requests,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      message: 'Requests retrieved successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getRequest = async (req, res) => {
  try {
    const { id } = req.params;

    const request = getOne(
      `SELECT r.*, e.name as employee_name, e.employee_id as employee_code,
              ma.full_name as manager_approved_by_name,
              ia.full_name as it_approved_by_name
       FROM requests r
       LEFT JOIN employees e ON r.employee_id = e.id
       LEFT JOIN users ma ON r.manager_approval_by = ma.id
       LEFT JOIN users ia ON r.it_approval_by = ia.id
       WHERE r.id = ?`,
      [id]
    );

    if (!request) {
      return res.status(404).json({ success: false, data: null, message: 'Request not found' });
    }

    res.json({ success: true, data: request, message: 'Request retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const createRequest = async (req, res) => {
  try {
    const {
      employee_id, category_id, category_requested, request_type, priority,
      justification
    } = req.body;

    const finalCategory = category_requested || category_id || null;

    const result = runQuery(
      `INSERT INTO requests (employee_id, category_requested, request_type, priority, justification, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'pending', datetime('now'), datetime('now'))`,
      [
        employee_id, finalCategory, request_type || null,
        priority || 'medium', justification || null,
      ]
    );

    saveDb();

    const newRequest = getOne('SELECT * FROM requests WHERE id = ?', [result.lastInsertRowid]);

    res.status(201).json({ success: true, data: newRequest, message: 'Request created successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const updateRequest = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = getOne('SELECT id FROM requests WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, data: null, message: 'Request not found' });
    }

    const allowedFields = [
      'employee_id', 'category_requested', 'request_type', 'priority',
      'justification', 'status',
    ];
    const updates = [];
    const params = [];

    const body = { ...req.body };
    if (body.category_id !== undefined && body.category_requested === undefined) {
      body.category_requested = body.category_id;
    }

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(body[field]);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, data: null, message: 'No fields to update' });
    }

    updates.push("updated_at = datetime('now')");
    params.push(id);

    runQuery(
      `UPDATE requests SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    saveDb();

    const updated = getOne('SELECT * FROM requests WHERE id = ?', [id]);

    res.json({ success: true, data: updated, message: 'Request updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const managerApprove = async (req, res) => {
  try {
    const { id } = req.params;
    const { manager_remarks } = req.body;

    const existing = getOne('SELECT id FROM requests WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, data: null, message: 'Request not found' });
    }

    runQuery(
      `UPDATE requests SET
        status = 'manager_approved',
        manager_approval_by = ?,
        manager_approval_date = datetime('now'),
        manager_remarks = ?,
        updated_at = datetime('now')
       WHERE id = ?`,
      [req.user.id, manager_remarks || null, id]
    );

    saveDb();

    const updated = getOne('SELECT * FROM requests WHERE id = ?', [id]);

    res.json({ success: true, data: updated, message: 'Request approved by manager' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const managerReject = async (req, res) => {
  try {
    const { id } = req.params;
    const { manager_remarks } = req.body;

    const existing = getOne('SELECT id FROM requests WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, data: null, message: 'Request not found' });
    }

    runQuery(
      `UPDATE requests SET
        status = 'manager_rejected',
        manager_approval_by = ?,
        manager_approval_date = datetime('now'),
        manager_remarks = ?,
        updated_at = datetime('now')
       WHERE id = ?`,
      [req.user.id, manager_remarks || null, id]
    );

    saveDb();

    const updated = getOne('SELECT * FROM requests WHERE id = ?', [id]);

    res.json({ success: true, data: updated, message: 'Request rejected by manager' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const itApprove = async (req, res) => {
  try {
    const { id } = req.params;
    const { it_remarks } = req.body;

    const existing = getOne('SELECT id FROM requests WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, data: null, message: 'Request not found' });
    }

    runQuery(
      `UPDATE requests SET
        status = 'it_approved',
        it_approval_by = ?,
        it_approval_date = datetime('now'),
        it_remarks = ?,
        updated_at = datetime('now')
       WHERE id = ?`,
      [req.user.id, it_remarks || null, id]
    );

    saveDb();

    const updated = getOne('SELECT * FROM requests WHERE id = ?', [id]);

    res.json({ success: true, data: updated, message: 'Request approved by IT' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const itReject = async (req, res) => {
  try {
    const { id } = req.params;
    const { it_remarks } = req.body;

    const existing = getOne('SELECT id FROM requests WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, data: null, message: 'Request not found' });
    }

    runQuery(
      `UPDATE requests SET
        status = 'it_rejected',
        it_approval_by = ?,
        it_approval_date = datetime('now'),
        it_remarks = ?,
        updated_at = datetime('now')
       WHERE id = ?`,
      [req.user.id, it_remarks || null, id]
    );

    saveDb();

    const updated = getOne('SELECT * FROM requests WHERE id = ?', [id]);

    res.json({ success: true, data: updated, message: 'Request rejected by IT' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const fulfillRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { fulfilled_asset_id } = req.body;

    const request = getOne('SELECT * FROM requests WHERE id = ?', [id]);
    if (!request) {
      return res.status(404).json({ success: false, data: null, message: 'Request not found' });
    }

    if (!fulfilled_asset_id) {
      return res.status(400).json({ success: false, data: null, message: 'fulfilled_asset_id is required' });
    }

    const asset = getOne('SELECT * FROM assets WHERE id = ?', [fulfilled_asset_id]);
    if (!asset) {
      return res.status(404).json({ success: false, data: null, message: 'Asset not found' });
    }

    // Update request status
    runQuery(
      `UPDATE requests SET
        status = 'fulfilled',
        fulfilled_asset_id = ?,
        updated_at = datetime('now')
       WHERE id = ?`,
      [fulfilled_asset_id, id]
    );

    // Assign asset to the requesting employee
    runQuery(
      `UPDATE assets SET
        assigned_to = ?,
        status = 'assigned',
        updated_at = datetime('now')
       WHERE id = ?`,
      [request.employee_id, fulfilled_asset_id]
    );

    // Create asset_history entry
    runQuery(
      `INSERT INTO asset_history (asset_id, event_type, from_employee, to_employee, description, performed_by, created_at)
       VALUES (?, 'assigned', ?, ?, ?, ?, datetime('now'))`,
      [
        fulfilled_asset_id,
        asset.assigned_to || null,
        request.employee_id,
        `Fulfilled from request #${id}`,
        req.user.id
      ]
    );

    saveDb();

    const updated = getOne('SELECT * FROM requests WHERE id = ?', [id]);

    res.json({ success: true, data: updated, message: 'Request fulfilled successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};
