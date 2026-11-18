import { runQuery, getAll, getOne, saveDb } from '../config/database.js';

export const getEmployees = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const { search, department_id } = req.query;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (search) {
      whereClause += ` AND (e.name LIKE ? OR e.employee_id LIKE ? OR e.email LIKE ? OR e.designation LIKE ?)`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    if (department_id) {
      whereClause += ` AND e.department_id = ?`;
      params.push(department_id);
    }

    const countResult = getOne(
      `SELECT COUNT(*) as total FROM employees e ${whereClause}`,
      params
    );
    const total = countResult ? countResult.total : 0;

    const employees = getAll(
      `SELECT e.*, d.name as department_name
       FROM employees e
       LEFT JOIN departments d ON e.department_id = d.id
       ${whereClause}
       ORDER BY e.name ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: {
        employees,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      message: 'Employees retrieved successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const employee = getOne(
      `SELECT e.*, d.name as department_name
       FROM employees e
       LEFT JOIN departments d ON e.department_id = d.id
       WHERE e.id = ?`,
      [id]
    );

    if (!employee) {
      return res.status(404).json({ success: false, data: null, message: 'Employee not found' });
    }

    res.json({ success: true, data: employee, message: 'Employee retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const createEmployee = async (req, res) => {
  try {
    const { employee_id, name, email, phone, designation, department_id, date_of_joining, location, joining_date, office_location } = req.body;

    if (!employee_id || !name) {
      return res.status(400).json({ success: false, data: null, message: 'employee_id and name are required' });
    }

    const existing = getOne('SELECT id FROM employees WHERE employee_id = ?', [employee_id]);
    if (existing) {
      return res.status(409).json({ success: false, data: null, message: 'Employee with this employee_id already exists' });
    }

    const finalJoiningDate = joining_date || date_of_joining || null;
    const finalLocation = office_location || location || null;

    const result = runQuery(
      `INSERT INTO employees (employee_id, name, email, phone, designation, department_id, joining_date, office_location, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
      [employee_id, name, email || null, phone || null, designation || null, department_id || null, finalJoiningDate, finalLocation]
    );

    saveDb();

    const newEmployee = getOne('SELECT * FROM employees WHERE id = ?', [result.lastInsertRowid]);

    res.status(201).json({ success: true, data: newEmployee, message: 'Employee created successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = getOne('SELECT id FROM employees WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, data: null, message: 'Employee not found' });
    }

    const allowedFields = [
      'employee_id', 'name', 'email', 'phone', 'designation', 'department_id',
      'joining_date', 'office_location'
    ];
    const updates = [];
    const params = [];

    const body = { ...req.body };
    if (body.date_of_joining !== undefined) {
      body.joining_date = body.date_of_joining;
    }
    if (body.location !== undefined) {
      body.office_location = body.location;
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
      `UPDATE employees SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    saveDb();

    const updated = getOne(
      `SELECT e.*, d.name as department_name
       FROM employees e
       LEFT JOIN departments d ON e.department_id = d.id
       WHERE e.id = ?`,
      [id]
    );

    res.json({ success: true, data: updated, message: 'Employee updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const deleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = getOne('SELECT id FROM employees WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, data: null, message: 'Employee not found' });
    }

    runQuery('DELETE FROM employees WHERE id = ?', [id]);
    saveDb();

    res.json({ success: true, data: null, message: 'Employee deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getEmployeeAssets = async (req, res) => {
  try {
    const { id } = req.params;

    const employee = getOne('SELECT id FROM employees WHERE id = ?', [id]);
    if (!employee) {
      return res.status(404).json({ success: false, data: null, message: 'Employee not found' });
    }

    const assets = getAll(
      `SELECT a.*, c.name as category_name, d.name as department_name
       FROM assets a
       LEFT JOIN categories c ON a.category_id = c.id
       LEFT JOIN departments d ON a.department_id = d.id
       WHERE a.assigned_to = ?
       ORDER BY a.asset_name ASC`,
      [id]
    );

    res.json({ success: true, data: assets, message: 'Employee assets retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getEmployeeHistory = async (req, res) => {
  try {
    const { id } = req.params;

    const employee = getOne('SELECT id FROM employees WHERE id = ?', [id]);
    if (!employee) {
      return res.status(404).json({ success: false, data: null, message: 'Employee not found' });
    }

    const history = getAll(
      `SELECT ah.*, a.asset_name
       FROM asset_history ah
       LEFT JOIN assets a ON ah.asset_id = a.id
       WHERE ah.from_employee = ? OR ah.to_employee = ?
       ORDER BY ah.created_at DESC`,
      [id, id]
    );

    res.json({ success: true, data: history, message: 'Employee history retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};
