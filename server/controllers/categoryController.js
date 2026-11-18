import { runQuery, getAll, getOne, saveDb } from '../config/database.js';

export const getCategories = async (req, res) => {
  try {
    const categories = getAll(
      `SELECT c.*,
              (SELECT COUNT(*) FROM assets WHERE category_id = c.id) as asset_count
       FROM categories c
       ORDER BY c.parent_category ASC, c.name ASC`
    );

    res.json({ success: true, data: categories, message: 'Categories retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const category = getOne(
      `SELECT c.*,
              (SELECT COUNT(*) FROM assets WHERE category_id = c.id) as asset_count
       FROM categories c
       WHERE c.id = ?`,
      [id]
    );

    if (!category) {
      return res.status(404).json({ success: false, data: null, message: 'Category not found' });
    }

    res.json({ success: true, data: category, message: 'Category retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const createCategory = async (req, res) => {
  try {
    const { name, parent_category, description, depreciation_rate, expected_life_years } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, data: null, message: 'Category name is required' });
    }

    const result = runQuery(
      `INSERT INTO categories (name, parent_category, description, depreciation_rate, expected_life_years, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
      [name, parent_category || null, description || null, depreciation_rate || null, expected_life_years || null]
    );

    saveDb();

    const newCategory = getOne('SELECT * FROM categories WHERE id = ?', [result.lastInsertRowid]);

    res.status(201).json({ success: true, data: newCategory, message: 'Category created successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = getOne('SELECT id FROM categories WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, data: null, message: 'Category not found' });
    }

    const allowedFields = ['name', 'parent_category', 'description', 'depreciation_rate', 'expected_life_years'];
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
      `UPDATE categories SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    saveDb();

    const updated = getOne('SELECT * FROM categories WHERE id = ?', [id]);

    res.json({ success: true, data: updated, message: 'Category updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = getOne('SELECT id FROM categories WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, data: null, message: 'Category not found' });
    }

    runQuery('DELETE FROM categories WHERE id = ?', [id]);
    saveDb();

    res.json({ success: true, data: null, message: 'Category deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};
