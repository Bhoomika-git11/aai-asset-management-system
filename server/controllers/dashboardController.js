import { runQuery, getAll, getOne, saveDb } from '../config/database.js';

export const getStats = async (req, res) => {
  try {
    const totalAssets = getOne('SELECT COUNT(*) as count FROM assets')?.count || 0;
    const activeAssets = getOne("SELECT COUNT(*) as count FROM assets WHERE status != 'disposed'")?.count || 0;
    const availableAssets = getOne("SELECT COUNT(*) as count FROM assets WHERE status = 'available'")?.count || 0;
    const assignedAssets = getOne("SELECT COUNT(*) as count FROM assets WHERE status = 'assigned'")?.count || 0;
    const underRepairAssets = getOne("SELECT COUNT(*) as count FROM assets WHERE status = 'under_repair'")?.count || 0;
    const disposedAssets = getOne("SELECT COUNT(*) as count FROM assets WHERE status = 'disposed'")?.count || 0;
    const warrantyExpiring30d = getOne(
      "SELECT COUNT(*) as count FROM assets WHERE warranty_expiry BETWEEN date('now') AND date('now','+30 days')"
    )?.count || 0;
    const totalValue = getOne('SELECT SUM(purchase_cost) as total FROM assets')?.total || 0;
    const assetsOlderThan5y = getOne(
      "SELECT COUNT(*) as count FROM assets WHERE purchase_date < date('now','-5 years')"
    )?.count || 0;
    const dueForReplacement = getOne(
      'SELECT COUNT(*) as count FROM assets WHERE health_score < 40'
    )?.count || 0;

    res.json({
      success: true,
      data: {
        total: totalAssets,
        active: activeAssets,
        available: availableAssets,
        assigned: assignedAssets,
        under_repair: underRepairAssets,
        disposed: disposedAssets,
        warranty_expiring: warrantyExpiring30d,
        total_value: totalValue,
        older_than_5y: assetsOlderThan5y,
        due_for_replacement: dueForReplacement,
        
        totalAssets,
        activeAssets,
        availableAssets,
        assignedAssets,
        underRepairAssets,
        disposedAssets,
        warrantyExpiring30d,
        totalValue,
        assetsOlderThan5y,
        dueForReplacement,
      },
      message: 'Dashboard stats retrieved successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getCategoryDistribution = async (req, res) => {
  try {
    const colors = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF', '#7BC8A4', '#E7E9ED'];

    const categories = getAll(
      `SELECT c.name, COUNT(a.id) as value
       FROM categories c
       LEFT JOIN assets a ON a.category_id = c.id
       GROUP BY c.id, c.name
       ORDER BY value DESC`
    );

    const data = categories.map((cat, index) => ({
      name: cat.name,
      value: cat.value,
      color: colors[index % colors.length],
    }));

    res.json({ success: true, data, message: 'Category distribution retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getDepartmentDistribution = async (req, res) => {
  try {
    const departments = getAll(
      `SELECT d.name, COUNT(a.id) as value
       FROM departments d
       LEFT JOIN assets a ON a.department_id = d.id
       GROUP BY d.id, d.name
       ORDER BY value DESC`
    );

    res.json({ success: true, data: departments, message: 'Department distribution retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getYearlyPurchases = async (req, res) => {
  try {
    const purchases = getAll(
      `SELECT strftime('%Y', purchase_date) as year,
              COUNT(*) as count,
              SUM(purchase_cost) as totalCost
       FROM assets
       WHERE purchase_date IS NOT NULL
       GROUP BY strftime('%Y', purchase_date)
       ORDER BY year ASC`
    );

    res.json({ success: true, data: purchases, message: 'Yearly purchases retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getStatusDistribution = async (req, res) => {
  try {
    const statusColors = {
      assigned: '#4BC0C0',
      available: '#36A2EB',
      under_repair: '#FF6384',
      disposed: '#C9CBCF',
      in_storage: '#FFCE56',
    };

    const statuses = getAll(
      `SELECT status as name, COUNT(*) as value
       FROM assets
       GROUP BY status
       ORDER BY value DESC`
    );

    const data = statuses.map((s) => ({
      name: s.name,
      value: s.value,
      color: statusColors[s.name] || '#999999',
    }));

    res.json({ success: true, data, message: 'Status distribution retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getDepartmentHeatmap = async (req, res) => {
  try {
    const departments = getAll('SELECT id, name FROM departments ORDER BY name ASC');
    const categories = getAll('SELECT id, name FROM categories ORDER BY name ASC');

    const data = [];

    for (const dept of departments) {
      const row = [];
      for (const cat of categories) {
        const result = getOne(
          'SELECT COUNT(*) as count FROM assets WHERE department_id = ? AND category_id = ?',
          [dept.id, cat.id]
        );
        row.push(result?.count || 0);
      }
      data.push(row);
    }

    res.json({
      success: true,
      data: {
        departments: departments.map((d) => d.name),
        categories: categories.map((c) => c.name),
        data,
      },
      message: 'Department heatmap retrieved successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getRecentActivity = async (req, res) => {
  try {
    const activities = getAll(
      `SELECT al.*, u.full_name as user_name
       FROM audit_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.created_at DESC
       LIMIT 20`
    );

    res.json({ success: true, data: activities, message: 'Recent activity retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getWarrantyCalendar = async (req, res) => {
  try {
    const assets = getAll(
      `SELECT a.*, c.name as category_name, d.name as department_name, e.name as assigned_to_name
       FROM assets a
       LEFT JOIN categories c ON a.category_id = c.id
       LEFT JOIN departments d ON a.department_id = d.id
       LEFT JOIN employees e ON a.assigned_to = e.id
       WHERE a.warranty_expiry BETWEEN date('now') AND date('now','+90 days')
       ORDER BY a.warranty_expiry ASC`
    );

    res.json({ success: true, data: assets, message: 'Warranty calendar retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getMonthlyTrend = async (req, res) => {
  try {
    const trends = getAll(
      `SELECT strftime('%Y-%m', purchase_date) as month,
              COUNT(*) as count
       FROM assets
       WHERE purchase_date >= date('now', '-12 months')
         AND purchase_date IS NOT NULL
       GROUP BY strftime('%Y-%m', purchase_date)
       ORDER BY month ASC`
    );

    res.json({ success: true, data: trends, message: 'Monthly trend retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getHealthDistribution = async (req, res) => {
  try {
    const ranges = [
      { label: 'Critical', min: 0, max: 20 },
      { label: 'Poor', min: 21, max: 40 },
      { label: 'Fair', min: 41, max: 60 },
      { label: 'Good', min: 61, max: 80 },
      { label: 'Excellent', min: 81, max: 100 },
    ];

    const data = ranges.map((range) => {
      const result = getOne(
        'SELECT COUNT(*) as count FROM assets WHERE health_score >= ? AND health_score <= ?',
        [range.min, range.max]
      );
      return {
        name: range.label,
        range: `${range.min}-${range.max}`,
        value: result?.count || 0,
      };
    });

    res.json({ success: true, data, message: 'Health distribution retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getCostByDepartment = async (req, res) => {
  try {
    const data = getAll(
      `SELECT d.name, SUM(a.purchase_cost) as totalCost
       FROM assets a
       JOIN departments d ON a.department_id = d.id
       WHERE a.purchase_cost IS NOT NULL
       GROUP BY d.id, d.name
       ORDER BY totalCost DESC`
    );

    res.json({ success: true, data, message: 'Cost by department retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getAgeDistribution = async (req, res) => {
  try {
    const ranges = [
      { label: '0-1 years', minDays: 0, maxDays: 365 },
      { label: '1-2 years', minDays: 365, maxDays: 730 },
      { label: '2-3 years', minDays: 730, maxDays: 1095 },
      { label: '3-5 years', minDays: 1095, maxDays: 1825 },
      { label: '5-7 years', minDays: 1825, maxDays: 2555 },
      { label: '7+ years', minDays: 2555, maxDays: 999999 },
    ];

    const data = ranges.map((range) => {
      const result = getOne(
        `SELECT COUNT(*) as count FROM assets
         WHERE purchase_date IS NOT NULL
           AND (julianday('now') - julianday(purchase_date)) >= ?
           AND (julianday('now') - julianday(purchase_date)) < ?`,
        [range.minDays, range.maxDays]
      );
      return {
        name: range.label,
        value: result?.count || 0,
      };
    });

    res.json({ success: true, data, message: 'Age distribution retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getTopVendors = async (req, res) => {
  try {
    const vendors = getAll(
      `SELECT vendor as name, COUNT(*) as count, SUM(purchase_cost) as totalCost
       FROM assets
       WHERE vendor IS NOT NULL AND vendor != ''
       GROUP BY vendor
       ORDER BY count DESC
       LIMIT 10`
    );

    res.json({ success: true, data: vendors, message: 'Top vendors retrieved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const getAuditLogs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const offset = (page - 1) * limit;
    const { search, action, entity_type } = req.query;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (search) {
      whereClause += ` AND (al.user_email LIKE ? OR al.action LIKE ? OR al.entity_type LIKE ? OR al.details LIKE ?)`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    if (action) {
      whereClause += ` AND al.action = ?`;
      params.push(action);
    }

    if (entity_type) {
      whereClause += ` AND al.entity_type = ?`;
      params.push(entity_type);
    }

    const countResult = getOne(
      `SELECT COUNT(*) as total FROM audit_logs al ${whereClause}`,
      params
    );
    const total = countResult ? countResult.total : 0;

    const logs = getAll(
      `SELECT al.*, u.full_name as user_name
       FROM audit_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ${whereClause}
       ORDER BY al.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      message: 'Audit logs retrieved successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

