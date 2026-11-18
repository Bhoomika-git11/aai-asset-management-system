import { runQuery, getAll, getOne, saveDb } from '../config/database.js';

export const globalSearch = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim() === '') {
      return res.json({
        success: true,
        data: { assets: [], employees: [], departments: [] },
        message: 'No search query provided',
      });
    }

    const searchTerm = `%${q.trim()}%`;

    // Search assets
    const assets = getAll(
      `SELECT id, asset_id, asset_name, serial_number, brand, model, status
       FROM assets
       WHERE asset_id LIKE ? OR asset_name LIKE ? OR serial_number LIKE ? OR brand LIKE ? OR model LIKE ?
       LIMIT 10`,
      [searchTerm, searchTerm, searchTerm, searchTerm, searchTerm]
    );

    // Search employees
    const employees = getAll(
      `SELECT id, employee_id, name, email, designation
       FROM employees
       WHERE name LIKE ? OR employee_id LIKE ? OR email LIKE ? OR designation LIKE ?
       LIMIT 10`,
      [searchTerm, searchTerm, searchTerm, searchTerm]
    );

    // Search departments
    const departments = getAll(
      `SELECT id, name, code
       FROM departments
       WHERE name LIKE ? OR code LIKE ?
       LIMIT 10`,
      [searchTerm, searchTerm]
    );

    res.json({
      success: true,
      data: { assets, employees, departments },
      message: 'Search results retrieved successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};
