import {
  getReplacementRecommendations,
  calculatePriorityScore,
  getFairDistributionScore,
  calculateHealthScore,
  getFailureProbability,
  getPredictiveMaintenance,
  getBudgetPrediction,
  detectDuplicates,
  detectGhostAssets,
  getAIInsights,
} from '../services/aiEngine.js';

import { getAll, getOne } from '../config/database.js';

// ─── Replacement Recommendations ─────────────────────────────────────────────

export function getReplacements(req, res) {
  try {
    const recommendations = getReplacementRecommendations();
    res.json({
      success: true,
      data: recommendations,
      total: recommendations.length,
    });
  } catch (error) {
    console.error('Error getting replacements:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}

// ─── Priority Score ──────────────────────────────────────────────────────────

export function getPriorityScore(req, res) {
  try {
    const employeeId = req.params.id;
    const result = calculatePriorityScore(employeeId);
    if (!result) {
      return res.status(404).json({ success: false, error: 'Employee not found' });
    }
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error calculating priority score:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}

// ─── Fair Distribution ───────────────────────────────────────────────────────

export function getFairDistribution(req, res) {
  try {
    const distribution = getFairDistributionScore();
    const underserved = distribution.filter((e) => e.is_underserved);
    res.json({
      success: true,
      data: distribution,
      total: distribution.length,
      underserved_count: underserved.length,
    });
  } catch (error) {
    console.error('Error getting fair distribution:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}

// ─── Health Score ─────────────────────────────────────────────────────────────

export function getHealthScore(req, res) {
  try {
    const assetId = req.params.id;
    const result = calculateHealthScore(assetId);
    if (!result) {
      return res.status(404).json({ success: false, error: 'Asset not found' });
    }
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error calculating health score:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}

// ─── Failure Probability ─────────────────────────────────────────────────────

export function getFailureProbabilityCtrl(req, res) {
  try {
    const assetId = req.params.id;
    const result = getFailureProbability(assetId);
    if (!result) {
      return res.status(404).json({ success: false, error: 'Asset not found' });
    }
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error calculating failure probability:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}

// ─── Predictive Maintenance ──────────────────────────────────────────────────

export function getPredictiveMaintenanceCtrl(req, res) {
  try {
    const predictions = getPredictiveMaintenance();
    res.json({
      success: true,
      data: predictions,
      total: predictions.length,
    });
  } catch (error) {
    console.error('Error getting predictive maintenance:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}

// ─── Budget Prediction ───────────────────────────────────────────────────────

export function getBudgetPredictionCtrl(req, res) {
  try {
    const budget = getBudgetPrediction();
    res.json({ success: true, data: budget });
  } catch (error) {
    console.error('Error getting budget prediction:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}

// ─── Duplicates ──────────────────────────────────────────────────────────────

export function getDuplicates(req, res) {
  try {
    const duplicates = detectDuplicates();
    res.json({
      success: true,
      data: duplicates,
      total: duplicates.length,
    });
  } catch (error) {
    console.error('Error detecting duplicates:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}

// ─── Ghost Assets ────────────────────────────────────────────────────────────

export function getGhostAssetsCtrl(req, res) {
  try {
    const ghosts = detectGhostAssets();
    res.json({
      success: true,
      data: ghosts,
      total: ghosts.length,
    });
  } catch (error) {
    console.error('Error detecting ghost assets:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}

// ─── AI Insights ─────────────────────────────────────────────────────────────

export function getInsights(req, res) {
  try {
    const insights = getAIInsights();
    res.json({
      success: true,
      data: insights,
      total: insights.length,
    });
  } catch (error) {
    console.error('Error getting AI insights:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}

// ─── Chatbot ─────────────────────────────────────────────────────────────────

export function chatbot(req, res) {
  try {
    const message = (req.body.query || req.body.message || '').trim();
    if (!message) {
      return res.json({
        success: true,
        data: {
          response: 'Please enter a question or query about your IT assets.',
          results: [],
          query_type: 'empty',
          tool_calls: []
        },
      });
    }

    const lower = message.toLowerCase();
    let response = '';
    let results = [];
    let queryType = 'unknown';
    const toolCalls = [];

    // Helper to get logged-in employee record for RLS
    const getViewerEmployee = () => {
      return getOne('SELECT id, name, email FROM employees WHERE user_id = ? OR email = ?', [req.user.id, req.user.email]);
    };

    // RLS: Viewers can only query themselves
    const checkRls = (nameOrEmailOrId) => {
      if (req.user.role === 'viewer') {
        const employee = getViewerEmployee();
        if (!employee) return false;
        const inputStr = String(nameOrEmailOrId).toLowerCase().trim();
        const ownId = String(employee.id);
        const ownName = String(employee.name).toLowerCase().trim();
        const ownEmail = String(employee.email).toLowerCase().trim();
        return inputStr.includes(ownId) || inputStr.includes(ownName) || inputStr.includes(ownEmail);
      }
      return true;
    };

    // ── Tool 6: get_pending_approvals_summary ─────────────────────────────
    if (lower.includes('approv') || lower.includes('requests waiting') || lower.includes('requests pending')) {
      queryType = 'pending_approvals_summary';
      
      if (req.user.role === 'viewer') {
        toolCalls.push({
          name: 'get_pending_approvals_summary',
          description: 'Counts and lists pending requests',
          arguments: {},
          result: 'refused'
        });
        response = 'Access Denied: As a staff user, you do not have permission to view pending approvals.';
        return res.json({ success: true, data: { response, results: [], query_type: queryType, tool_calls: toolCalls } });
      }

      toolCalls.push({
        name: 'get_pending_approvals_summary',
        description: 'Counts and lists pending requests',
        arguments: {},
        result: 'success'
      });

      const list = getAll("SELECT * FROM approvals WHERE status = 'pending'");
      results = list.map(item => {
        try { return { ...item, payload: JSON.parse(item.payload) }; } catch (e) { return item; }
      });
      response = results.length > 0
        ? `There are ${results.length} pending approval request(s) waiting:\n` +
          results.map(r => `• Request #${r.id} (${r.request_type}) by ${r.requested_by_name}`).join('\n')
        : 'There are no pending approval requests currently.';
      
      return res.json({ success: true, data: { response, results, query_type: queryType, tool_calls: toolCalls } });
    }

    // ── Tool 5: get_low_stock_categories ─────────────────────────────────
    if (lower.includes('low stock') || lower.includes('running low') || lower.includes('threshold')) {
      queryType = 'get_low_stock_categories';
      toolCalls.push({
        name: 'get_low_stock_categories',
        description: 'Returns categories under their low stock threshold',
        arguments: {},
        result: 'success'
      });

      // Get count of available assets per category
      results = getAll(
        `SELECT c.name as category, COUNT(a.id) as count
         FROM categories c
         LEFT JOIN assets a ON c.id = a.category_id AND a.status = 'available'
         GROUP BY c.id`
      );

      const lowStock = results.filter(r => r.count < 5);
      response = lowStock.length > 0
        ? `The following categories are running low on available stock (under threshold of 5):\n` +
          lowStock.map(r => `• ${r.category}: ${r.count} available`).join('\n')
        : 'All asset categories have sufficient available stock levels.';
      
      return res.json({ success: true, data: { response, results: lowStock, query_type: queryType, tool_calls: toolCalls } });
    }

    // ── Tool 2: get_asset_by_tag ─────────────────────────────────────────
    const tagMatch = lower.match(/(?:asset\s+|about\s+|tag\s+)(igi-ast-\d+|aai\/[a-z0-9\/]+)/i);
    if (tagMatch) {
      const tag = tagMatch[1].toUpperCase();
      queryType = 'get_asset_by_tag';

      const asset = getOne(
        `SELECT a.*, c.name as category, e.name as assigned_to_name
         FROM assets a
         LEFT JOIN categories c ON a.category_id = c.id
         LEFT JOIN employees e ON a.assigned_to = e.id
         WHERE a.asset_id = ?`,
        [tag]
      );

      if (!asset) {
        toolCalls.push({
          name: 'get_asset_by_tag',
          description: 'Look up one asset by its exact tag/ID',
          arguments: { tag },
          result: 'not_found'
        });
        response = `No asset found with tag/ID "${tag}".`;
        return res.json({ success: true, data: { response, results: [], query_type: queryType, tool_calls: toolCalls } });
      }

      // RLS Check
      if (req.user.role === 'viewer') {
        const emp = getViewerEmployee();
        if (!emp || asset.assigned_to !== emp.id) {
          toolCalls.push({
            name: 'get_asset_by_tag',
            description: 'Look up one asset by its exact tag/ID',
            arguments: { tag },
            result: 'refused'
          });
          response = 'Access Denied: As a staff user, you can only view details of your own assigned assets.';
          return res.json({ success: true, data: { response, results: [], query_type: queryType, tool_calls: toolCalls } });
        }
      }

      toolCalls.push({
        name: 'get_asset_by_tag',
        description: 'Look up one asset by its exact tag/ID',
        arguments: { tag },
        result: 'success'
      });

      results = [asset];
      response = `Asset Detail for ${tag}:\n` +
                 `• Name: ${asset.asset_name}\n` +
                 `• Category: ${asset.category || 'N/A'}\n` +
                 `• Brand/Model: ${asset.brand || 'N/A'} ${asset.model || 'N/A'}\n` +
                 `• Status: ${asset.status}\n` +
                 `• Assigned To: ${asset.assigned_to_name || 'Unassigned'}\n` +
                 `• Health Score: ${asset.health_score}/100`;
      
      return res.json({ success: true, data: { response, results, query_type: queryType, tool_calls: toolCalls } });
    }

    // ── Tool 3: get_user_details ─────────────────────────────────────────
    const userMatch = lower.match(/(?:who\s+is\s+user\s+id|details\s+for\s+username|profile\s+of)\s+(.+)/);
    if (userMatch) {
      const identifier = userMatch[1].replace(/[?\.!]$/g, '').trim();
      queryType = 'get_user_details';

      if (!checkRls(identifier)) {
        toolCalls.push({
          name: 'get_user_details',
          description: 'Look up a user profile and role details',
          arguments: { identifier },
          result: 'refused'
        });
        response = "Access Denied: As a staff user, you cannot view other users' profiles.";
        return res.json({ success: true, data: { response, results: [], query_type: queryType, tool_calls: toolCalls } });
      }

      toolCalls.push({
        name: 'get_user_details',
        description: 'Look up a user profile and role details',
        arguments: { identifier },
        result: 'success'
      });

      results = getAll(
        `SELECT u.id, u.email, u.role, u.full_name, e.designation, e.office_location
         FROM users u
         LEFT JOIN employees e ON u.email = e.email
         WHERE u.id = ? OR LOWER(u.full_name) LIKE ? OR LOWER(u.email) LIKE ?`,
        [Number(identifier) || -1, `%${identifier.toLowerCase()}%`, `%${identifier.toLowerCase()}%`]
      );

      response = results.length > 0
        ? `Found ${results.length} profile(s) matching "${identifier}":\n` +
          results.map(u => `• ${u.full_name} (${u.email}) — Role: ${u.role}, Title: ${u.designation || 'N/A'}`).join('\n')
        : `No profiles found matching "${identifier}".`;
      
      return res.json({ success: true, data: { response, results, query_type: queryType, tool_calls: toolCalls } });
    }

    // ── Tool 1: search_assets_by_person ──────────────────────────────────
    const whoHasMatch = lower.match(/(?:who\s+has|what\s+does|assets?\s+assigned\s+to)\s+(.+)/);
    if (whoHasMatch) {
      const name = whoHasMatch[1].replace(/(?:have|has|[?\.!])/g, '').trim();
      queryType = 'search_assets_by_person';

      if (!checkRls(name)) {
        toolCalls.push({
          name: 'search_assets_by_person',
          description: 'Look up all assets assigned to a person',
          arguments: { name },
          result: 'refused'
        });
        response = 'Access Denied: As a staff user, you can only query details about your own assigned assets.';
        return res.json({ success: true, data: { response, results: [], query_type: queryType, tool_calls: toolCalls } });
      }

      toolCalls.push({
        name: 'search_assets_by_person',
        description: 'Look up all assets assigned to a person',
        arguments: { name },
        result: 'success'
      });

      const words = name.split(/\s+/).filter(w => w.length > 0);
      let querySql = `
        SELECT a.asset_id, a.asset_name, a.brand, a.serial_number,
               e.name as assigned_to, d.name as department, c.name as category
        FROM assets a
        LEFT JOIN employees e ON a.assigned_to = e.id
        LEFT JOIN departments d ON a.department_id = d.id
        LEFT JOIN categories c ON a.category_id = c.id
        WHERE a.status = 'assigned'
      `;
      const queryParams = [];
      for (const word of words) {
        let cleanWord = word.toLowerCase();
        if (cleanWord.endsWith('s') && cleanWord.length > 3) {
          const singular = cleanWord.slice(0, -1);
          querySql += ` AND (LOWER(e.name) LIKE ? OR LOWER(e.email) LIKE ? OR LOWER(a.brand) LIKE ? OR LOWER(c.name) LIKE ?
                             OR LOWER(e.name) LIKE ? OR LOWER(e.email) LIKE ? OR LOWER(a.brand) LIKE ? OR LOWER(c.name) LIKE ?)`;
          const pattern1 = `%${cleanWord}%`;
          const pattern2 = `%${singular}%`;
          queryParams.push(pattern1, pattern1, pattern1, pattern1, pattern2, pattern2, pattern2, pattern2);
        } else {
          querySql += ` AND (LOWER(e.name) LIKE ? OR LOWER(e.email) LIKE ? OR LOWER(a.brand) LIKE ? OR LOWER(c.name) LIKE ?)`;
          const pattern = `%${cleanWord}%`;
          queryParams.push(pattern, pattern, pattern, pattern);
        }
      }

      results = getAll(querySql, queryParams);
      response = results.length > 0
        ? `Found ${results.length} asset(s) assigned to "${name}":\n` +
          results.map((r) => `• ${r.asset_name} (${r.brand || 'N/A'}) → ${r.assigned_to} [${r.department || 'N/A'}]`).join('\n')
        : `No assigned assets found matching "${name}".`;

      return res.json({ success: true, data: { response, results, query_type: queryType, tool_calls: toolCalls } });
    }

    // ── Tool 4: search_inventory (General Search / Fallback) ──────────────
    queryType = 'search_inventory';
    toolCalls.push({
      name: 'search_inventory',
      description: 'General search across catalog index',
      arguments: { query: message },
      result: 'success'
    });

    let inventorySql = `
      SELECT a.asset_id, a.asset_name, a.brand, a.status,
             c.name as category, e.name as assigned_to_name
      FROM assets a
      LEFT JOIN categories c ON a.category_id = c.id
      LEFT JOIN employees e ON a.assigned_to = e.id
      WHERE 1=1
    `;
    const inventoryParams = [];

    // RLS: Viewers see only their own assets
    if (req.user.role === 'viewer') {
      const emp = getViewerEmployee();
      if (emp) {
        inventorySql += ' AND a.assigned_to = ?';
        inventoryParams.push(emp.id);
      } else {
        inventorySql += ' AND a.assigned_to = -1';
      }
    }

    const searchWords = message.split(/\s+/).filter(w => w.length > 0);
    for (const w of searchWords) {
      let cleanW = w.toLowerCase();
      if (cleanW.endsWith('s') && cleanW.length > 3) {
        const singular = cleanW.slice(0, -1);
        inventorySql += ` AND (LOWER(a.brand) LIKE ? OR LOWER(c.name) LIKE ? OR LOWER(a.asset_name) LIKE ? OR LOWER(a.status) LIKE ?
                           OR LOWER(a.brand) LIKE ? OR LOWER(c.name) LIKE ? OR LOWER(a.asset_name) LIKE ? OR LOWER(a.status) LIKE ?)`;
        const pattern1 = `%${cleanW}%`;
        const pattern2 = `%${singular}%`;
        inventoryParams.push(pattern1, pattern1, pattern1, pattern1, pattern2, pattern2, pattern2, pattern2);
      } else {
        inventorySql += ` AND (LOWER(a.brand) LIKE ? OR LOWER(c.name) LIKE ? OR LOWER(a.asset_name) LIKE ? OR LOWER(a.status) LIKE ?)`;
        const pattern = `%${cleanW}%`;
        inventoryParams.push(pattern, pattern, pattern, pattern);
      }
    }

    results = getAll(inventorySql, inventoryParams);
    response = results.length > 0
      ? `Found ${results.length} asset(s) matching your search:\n` +
        results.slice(0, 15).map(r => `• ${r.asset_name} (${r.category}) — ${r.status} (${r.assigned_to_name || 'Unassigned'})`).join('\n') +
        (results.length > 15 ? `\n...and ${results.length - 15} more.` : '')
      : `No inventory records match your query "${message}".`;

    return res.json({ success: true, data: { response, results, query_type: queryType, tool_calls: toolCalls } });
  } catch (error) {
    console.error('Chatbot error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}
