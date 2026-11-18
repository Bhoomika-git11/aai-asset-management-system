import { runQuery, getAll, getOne, saveDb } from '../config/database.js';

export const getDepartments = async (req, res) => {
  try {
    const departments = getAll(
      `SELECT d.*,
              (SELECT COUNT(*) FROM assets WHERE department_id = d.id) as asset_count
       FROM departments d
       ORDER BY d.name ASC`
    );

    res.json({ success: true, data: departments, message: 'Departments retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getDepartment = async (req, res) => {
  try {
    const { id } = req.params;

    const department = getOne(
      `SELECT d.*,
              (SELECT COUNT(*) FROM assets WHERE department_id = d.id) as asset_count
       FROM departments d
       WHERE d.id = ?`,
      [id]
    );

    if (!department) {
      return res.status(404).json({ success: false, data: null, message: 'Department not found' });
    }

    res.json({ success: true, data: department, message: 'Department retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const createDepartment = async (req, res) => {
  try {
    const { name, code, description, head_of_department, location } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, data: null, message: 'Department name is required' });
    }

    if (code) {
      const existing = getOne('SELECT id FROM departments WHERE code = ?', [code]);
      if (existing) {
        return res.status(409).json({ success: false, data: null, message: 'Department with this code already exists' });
      }
    }

    const result = runQuery(
      `INSERT INTO departments (name, code, description, head_of_department, location, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
      [name, code || null, description || null, head_of_department || null, location || null]
    );

    saveDb();

    const newDepartment = getOne('SELECT * FROM departments WHERE id = ?', [result.lastInsertRowid]);

    res.status(201).json({ success: true, data: newDepartment, message: 'Department created successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = getOne('SELECT id FROM departments WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, data: null, message: 'Department not found' });
    }

    const allowedFields = ['name', 'code', 'description', 'head_of_department', 'location'];
    const updates = [];
    const params = [];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, data: null, message: 'No fields to update' });
    }

    updates.push("updated_at = datetime('now')");
    params.push(id);

    runQuery(
      `UPDATE departments SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    saveDb();

    const updated = getOne('SELECT * FROM departments WHERE id = ?', [id]);

    res.json({ success: true, data: updated, message: 'Department updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = getOne('SELECT id FROM departments WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, data: null, message: 'Department not found' });
    }

    runQuery('DELETE FROM departments WHERE id = ?', [id]);
    saveDb();

    res.json({ success: true, data: null, message: 'Department deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};
