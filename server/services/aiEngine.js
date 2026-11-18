import { getAll, getOne, runQuery, saveDb } from '../config/database.js';

// ─── Replacement Recommendations ─────────────────────────────────────────────

export function getReplacementRecommendations() {
  const assets = getAll(`
    SELECT a.*, c.name as category_name, c.expected_life_years as cat_life,
           e.name as assigned_to_name, d.name as department_name
    FROM assets a
    LEFT JOIN categories c ON a.category_id = c.id
    LEFT JOIN employees e ON a.assigned_to = e.id
    LEFT JOIN departments d ON a.department_id = d.id
    WHERE a.status IN ('assigned', 'available')
  `);

  const recommendations = [];
  const now = new Date();

  for (const asset of assets) {
    const reasons = [];
    let score = 0;

    // Age factor (max 30)
    const purchaseDate = asset.purchase_date ? new Date(asset.purchase_date) : now;
    const ageYears = (now - purchaseDate) / (365.25 * 24 * 60 * 60 * 1000);
    const expectedLife = asset.expected_life_years || asset.cat_life || 5;
    const ageRatio = Math.min((ageYears / expectedLife) * 30, 30);
    score += ageRatio;
    if (ageYears > expectedLife * 0.8) {
      reasons.push(`Asset is ${ageYears.toFixed(1)} years old (expected life: ${expectedLife} years)`);
    }

    // Warranty factor (max 25)
    if (asset.warranty_expiry) {
      const warrantyDate = new Date(asset.warranty_expiry);
      if (warrantyDate < now) {
        score += 25;
        reasons.push('Warranty has expired');
      }
    } else {
      score += 12;
      reasons.push('No warranty information available');
    }

    // Health factor (max 25)
    const healthScore = asset.health_score || 100;
    const healthFactor = (100 - healthScore) * 0.25;
    score += healthFactor;
    if (healthScore < 50) {
      reasons.push(`Low health score: ${healthScore}/100`);
    }

    // Specs outdated factor (max 20)
    let specsScore = 0;
    if (asset.ram) {
      const ramGB = parseInt(asset.ram);
      if (ramGB <= 4) {
        specsScore += 10;
        reasons.push('RAM is 4GB or less - below modern requirements');
      }
    }
    if (asset.operating_system) {
      const os = asset.operating_system.toLowerCase();
      if (os.includes('windows 7') || os.includes('windows 8') || os.includes('xp')) {
        specsScore += 10;
        reasons.push(`Outdated operating system: ${asset.operating_system}`);
      }
    }
    score += Math.min(specsScore, 20);

    score = Math.min(Math.round(score), 100);

    if (score > 40) {
      recommendations.push({
        asset_id: asset.asset_id,
        asset_name: asset.asset_name,
        category: asset.category_name,
        department: asset.department_name,
        assigned_to: asset.assigned_to_name,
        current_health: healthScore,
        age_years: parseFloat(ageYears.toFixed(1)),
        replacement_urgency_score: score,
        urgency_level: score >= 80 ? 'Critical' : score >= 60 ? 'High' : 'Medium',
        reasons,
        estimated_replacement_cost: asset.purchase_cost
          ? Math.round(asset.purchase_cost * 1.15)
          : null,
      });
    }
  }

  recommendations.sort((a, b) => b.replacement_urgency_score - a.replacement_urgency_score);
  return recommendations;
}

// ─── Priority Score ──────────────────────────────────────────────────────────

export function calculatePriorityScore(employeeId) {
  const employee = getOne(
    `SELECT e.*, d.name as department_name, d.priority_level
     FROM employees e
     LEFT JOIN departments d ON e.department_id = d.id
     WHERE e.id = ?`,
    [employeeId]
  );

  if (!employee) return null;

  const now = new Date();
  let score = 0;
  const breakdown = {};

  // Experience factor (max 20)
  const joiningDate = employee.joining_date ? new Date(employee.joining_date) : now;
  const experienceYears = (now - joiningDate) / (365.25 * 24 * 60 * 60 * 1000);
  const experienceScore = Math.min(experienceYears * 1.5, 20);
  score += experienceScore;
  breakdown.experience = {
    years: parseFloat(experienceYears.toFixed(1)),
    score: parseFloat(experienceScore.toFixed(2)),
    max: 20,
  };

  // Device age factor (max 25)
  const assignedAssets = getAll(
    `SELECT a.*, c.expected_life_years as cat_life
     FROM assets a
     LEFT JOIN categories c ON a.category_id = c.id
     WHERE a.assigned_to = ? AND a.status = 'assigned'
     ORDER BY a.purchase_date ASC`,
    [employeeId]
  );

  let deviceAgeScore = 0;
  let oldestDeviceAge = 0;
  if (assignedAssets.length > 0) {
    const oldest = assignedAssets[0];
    const oldestPurchase = oldest.purchase_date ? new Date(oldest.purchase_date) : now;
    oldestDeviceAge = (now - oldestPurchase) / (365.25 * 24 * 60 * 60 * 1000);
    deviceAgeScore = Math.min(oldestDeviceAge * 5, 25);
  }
  score += deviceAgeScore;
  breakdown.device_age = {
    oldest_device_years: parseFloat(oldestDeviceAge.toFixed(1)),
    assigned_asset_count: assignedAssets.length,
    score: parseFloat(deviceAgeScore.toFixed(2)),
    max: 25,
  };

  // Previous replacements factor (max 20) — fewer past replacements = higher priority
  const replacementRow = getOne(
    `SELECT COUNT(*) as count FROM asset_history WHERE to_employee = ?`,
    [employeeId]
  );
  const replacementCount = replacementRow ? replacementRow.count : 0;
  const replacementScore = Math.min(Math.max((3 - replacementCount) * 6.67, 0), 20);
  score += replacementScore;
  breakdown.previous_replacements = {
    count: replacementCount,
    score: parseFloat(replacementScore.toFixed(2)),
    max: 20,
  };

  // Department priority factor (max 20) — priority 1 is highest, so invert
  const priorityLevel = employee.priority_level || 3;
  const deptScore = Math.min((5 - priorityLevel) * 5, 20);
  score += Math.max(deptScore, 0);
  breakdown.department_priority = {
    priority_level: priorityLevel,
    department: employee.department_name,
    score: parseFloat(Math.max(deptScore, 0).toFixed(2)),
    max: 20,
  };

  // Critical role bonus (max 15)
  let roleBonus = 0;
  const designation = (employee.designation || '').toLowerCase();
  if (designation.includes('director') || designation.includes('gm') || designation.includes('atc')) {
    roleBonus = 15;
  } else if (designation.includes('manager')) {
    roleBonus = 10;
  } else if (designation.includes('senior')) {
    roleBonus = 5;
  }
  score += roleBonus;
  breakdown.role_bonus = {
    designation: employee.designation,
    score: roleBonus,
    max: 15,
  };

  // Cap at 100
  score = Math.min(Math.round(score), 100);
  const stars = Math.max(1, Math.min(Math.ceil(score / 20), 5));

  return {
    employee_id: employee.id,
    employee_name: employee.name,
    designation: employee.designation,
    department: employee.department_name,
    score,
    stars,
    breakdown,
  };
}

// ─── Fair Distribution Score ─────────────────────────────────────────────────

export function getFairDistributionScore() {
  const employees = getAll(
    `SELECT e.*, d.name as department_name, d.id as dept_id
     FROM employees e
     LEFT JOIN departments d ON e.department_id = d.id
     WHERE e.status = 'active' OR e.status IS NULL`
  );

  // Count assets per employee
  const assetCounts = getAll(
    `SELECT assigned_to, COUNT(*) as asset_count
     FROM assets
     WHERE status = 'assigned' AND assigned_to IS NOT NULL
     GROUP BY assigned_to`
  );
  const countMap = {};
  for (const row of assetCounts) {
    countMap[row.assigned_to] = row.asset_count;
  }

  // Compute department averages
  const deptTotals = {};
  const deptEmployeeCounts = {};
  for (const emp of employees) {
    const deptId = emp.dept_id || 'unknown';
    if (!deptTotals[deptId]) {
      deptTotals[deptId] = 0;
      deptEmployeeCounts[deptId] = 0;
    }
    deptTotals[deptId] += countMap[emp.id] || 0;
    deptEmployeeCounts[deptId] += 1;
  }
  const deptAverages = {};
  for (const deptId of Object.keys(deptTotals)) {
    deptAverages[deptId] = deptEmployeeCounts[deptId] > 0
      ? deptTotals[deptId] / deptEmployeeCounts[deptId]
      : 0;
  }

  // Build results
  const results = employees.map((emp) => {
    const deptId = emp.dept_id || 'unknown';
    const assetCount = countMap[emp.id] || 0;
    const deptAvg = deptAverages[deptId] || 0;
    const isUnderserved = deptAvg > 0 && assetCount < deptAvg * 0.5;
    const distributionScore = deptAvg > 0
      ? parseFloat(((assetCount / deptAvg) * 100).toFixed(1))
      : 0;

    return {
      employee_id: emp.id,
      employee_name: emp.name,
      designation: emp.designation,
      department: emp.department_name,
      asset_count: assetCount,
      department_average: parseFloat(deptAvg.toFixed(2)),
      distribution_score: distributionScore,
      is_underserved: isUnderserved,
    };
  });

  results.sort((a, b) => a.distribution_score - b.distribution_score);
  return results;
}

// ─── Health Score ─────────────────────────────────────────────────────────────

export function calculateHealthScore(assetId) {
  const asset = getOne(
    `SELECT a.*, c.expected_life_years as cat_life, c.name as category_name
     FROM assets a
     LEFT JOIN categories c ON a.category_id = c.id
     WHERE a.asset_id = ?`,
    [assetId]
  );

  if (!asset) return null;

  const now = new Date();
  const purchaseDate = asset.purchase_date ? new Date(asset.purchase_date) : now;
  const ageYears = (now - purchaseDate) / (365.25 * 24 * 60 * 60 * 1000);
  const expectedLife = asset.expected_life_years || asset.cat_life || 5;

  // Age factor (weight 0.30)
  const ageFactor = Math.max(0, 100 - (ageYears * 100 / expectedLife)) * 0.30;

  // Repair factor (weight 0.20)
  const repairRow = getOne(
    `SELECT COUNT(*) as count FROM maintenance_records WHERE asset_id = ?`,
    [asset.id]
  );
  const repairCount = repairRow ? repairRow.count : 0;
  const repairFactor = Math.max(0, 100 - repairCount * 15) * 0.20;

  // Warranty factor (weight 0.15)
  let warrantyFactor = 0;
  if (asset.warranty_expiry) {
    const warrantyDate = new Date(asset.warranty_expiry);
    warrantyFactor = warrantyDate > now ? 15 : 0;
  }

  // Spec factor (weight 0.20)
  let ramScore = 50;
  if (asset.ram) {
    const ramGB = parseInt(asset.ram);
    if (ramGB >= 32) ramScore = 100;
    else if (ramGB >= 16) ramScore = 80;
    else if (ramGB >= 8) ramScore = 50;
    else if (ramGB >= 4) ramScore = 20;
    else ramScore = 10;
  }

  let processorScore = 50;
  if (asset.processor) {
    const proc = asset.processor.toLowerCase();
    if (proc.includes('13th') || proc.includes('13000') || proc.includes('ryzen 7000')) {
      processorScore = 100;
    } else if (proc.includes('12th') || proc.includes('12000') || proc.includes('ryzen 6000')) {
      processorScore = 80;
    } else if (proc.includes('10th') || proc.includes('10000') || proc.includes('ryzen 4000')) {
      processorScore = 50;
    } else {
      processorScore = 30;
    }
  }

  const specFactor = ((ramScore + processorScore) / 2) * 0.20;

  // Usage factor (weight 0.15) — default baseline
  const usageFactor = 80 * 0.15;

  // Total health
  let totalHealth = ageFactor + repairFactor + warrantyFactor + specFactor + usageFactor;
  totalHealth = Math.max(0, Math.min(Math.round(totalHealth), 100));

  // Persist to DB
  runQuery(`UPDATE assets SET health_score = ? WHERE asset_id = ?`, [totalHealth, assetId]);
  saveDb();

  return {
    asset_id: assetId,
    asset_name: asset.asset_name,
    category: asset.category_name,
    score: totalHealth,
    breakdown: {
      age: {
        value: parseFloat(ageFactor.toFixed(2)),
        detail: `${ageYears.toFixed(1)} years old, expected life ${expectedLife} years`,
        weight: '30%',
      },
      repairs: {
        value: parseFloat(repairFactor.toFixed(2)),
        detail: `${repairCount} repair(s) on record`,
        weight: '20%',
      },
      warranty: {
        value: parseFloat(warrantyFactor.toFixed(2)),
        detail: asset.warranty_expiry
          ? `Warranty ${new Date(asset.warranty_expiry) > now ? 'active' : 'expired'}`
          : 'No warranty info',
        weight: '15%',
      },
      specs: {
        value: parseFloat(specFactor.toFixed(2)),
        detail: `RAM score: ${ramScore}, Processor score: ${processorScore}`,
        weight: '20%',
      },
      usage: {
        value: parseFloat(usageFactor.toFixed(2)),
        detail: 'Baseline usage factor',
        weight: '15%',
      },
    },
  };
}

// ─── Failure Probability ─────────────────────────────────────────────────────

export function getFailureProbability(assetId) {
  const asset = getOne(
    `SELECT a.*, c.expected_life_years as cat_life, c.name as category_name
     FROM assets a
     LEFT JOIN categories c ON a.category_id = c.id
     WHERE a.asset_id = ?`,
    [assetId]
  );

  if (!asset) return null;

  const now = new Date();
  const purchaseDate = asset.purchase_date ? new Date(asset.purchase_date) : now;
  const ageYears = (now - purchaseDate) / (365.25 * 24 * 60 * 60 * 1000);
  const expectedLife = asset.expected_life_years || asset.cat_life || 5;

  const baseRisk = 5;

  // Age factor
  const ageFactor = (ageYears / expectedLife) * 40;

  // Repair factor
  const repairRow = getOne(
    `SELECT COUNT(*) as count FROM maintenance_records WHERE asset_id = ?`,
    [asset.id]
  );
  const repairCount = repairRow ? repairRow.count : 0;
  const repairFactor = repairCount * 8;

  // Warranty factor
  let warrantyFactor = 0;
  if (asset.warranty_expiry) {
    const warrantyDate = new Date(asset.warranty_expiry);
    if (warrantyDate < now) warrantyFactor = 10;
  } else {
    warrantyFactor = 5;
  }

  const rawTotal = baseRisk + ageFactor + repairFactor + warrantyFactor;

  // Sigmoid-like clamping
  const probability = parseFloat(
    (100 / (1 + Math.exp(-0.1 * (rawTotal - 50)))).toFixed(1)
  );
  const clampedProbability = Math.max(0, Math.min(probability, 100));

  let riskLevel;
  if (clampedProbability >= 75) riskLevel = 'Critical';
  else if (clampedProbability >= 50) riskLevel = 'High';
  else if (clampedProbability >= 25) riskLevel = 'Medium';
  else riskLevel = 'Low';

  return {
    asset_id: assetId,
    asset_name: asset.asset_name,
    category: asset.category_name,
    probability: clampedProbability,
    risk_level: riskLevel,
    factors: {
      base_risk: baseRisk,
      age_factor: parseFloat(ageFactor.toFixed(2)),
      repair_factor: repairFactor,
      warranty_factor: warrantyFactor,
      raw_total: parseFloat(rawTotal.toFixed(2)),
      age_years: parseFloat(ageYears.toFixed(1)),
      expected_life: expectedLife,
      repair_count: repairCount,
    },
  };
}

// ─── Predictive Maintenance ──────────────────────────────────────────────────

export function getPredictiveMaintenance() {
  // Get assets that have at least 2 maintenance records
  const eligibleAssets = getAll(
    `SELECT a.id, a.asset_id, a.asset_name, a.serial_number,
            c.name as category_name, e.name as assigned_to_name,
            d.name as department_name
     FROM assets a
     LEFT JOIN categories c ON a.category_id = c.id
     LEFT JOIN employees e ON a.assigned_to = e.id
     LEFT JOIN departments d ON a.department_id = d.id
     WHERE a.id IN (
       SELECT asset_id FROM maintenance_records
       GROUP BY asset_id
       HAVING COUNT(*) >= 2
     )`
  );

  const now = new Date();
  const predictions = [];

  for (const asset of eligibleAssets) {
    const records = getAll(
      `SELECT scheduled_date FROM maintenance_records
       WHERE asset_id = ?
       ORDER BY scheduled_date ASC`,
      [asset.id]
    );

    if (records.length < 2) continue;

    // Calculate average interval between maintenance dates
    let totalInterval = 0;
    const dates = records.map((r) => new Date(r.scheduled_date));
    for (let i = 1; i < dates.length; i++) {
      totalInterval += (dates[i] - dates[i - 1]) / (24 * 60 * 60 * 1000);
    }
    const avgIntervalDays = totalInterval / (dates.length - 1);

    // Predict next maintenance
    const lastDate = dates[dates.length - 1];
    const predictedDate = new Date(lastDate.getTime() + avgIntervalDays * 24 * 60 * 60 * 1000);
    const daysUntilDue = (predictedDate - now) / (24 * 60 * 60 * 1000);

    const isDue = daysUntilDue <= 30;

    if (isDue) {
      predictions.push({
        asset_id: asset.asset_id,
        asset_name: asset.asset_name,
        serial_number: asset.serial_number,
        category: asset.category_name,
        assigned_to: asset.assigned_to_name,
        department: asset.department_name,
        last_maintenance: lastDate.toISOString().split('T')[0],
        predicted_next: predictedDate.toISOString().split('T')[0],
        days_until_due: Math.round(daysUntilDue),
        average_interval_days: Math.round(avgIntervalDays),
        maintenance_count: records.length,
        is_overdue: daysUntilDue < 0,
        urgency: daysUntilDue < 0 ? 'Overdue' : daysUntilDue <= 7 ? 'Urgent' : 'Upcoming',
      });
    }
  }

  predictions.sort((a, b) => a.days_until_due - b.days_until_due);
  return predictions;
}

// ─── Budget Prediction ───────────────────────────────────────────────────────

export function getBudgetPrediction() {
  const now = new Date();

  const assets = getAll(
    `SELECT a.*, c.name as category_name, c.expected_life_years as cat_life,
            d.name as department_name, e.name as assigned_to_name
     FROM assets a
     LEFT JOIN categories c ON a.category_id = c.id
     LEFT JOIN departments d ON a.department_id = d.id
     LEFT JOIN employees e ON a.assigned_to = e.id
     WHERE a.status IN ('assigned', 'available')`
  );

  // Category average costs
  const categoryAvgs = getAll(
    `SELECT category_id, AVG(purchase_cost) as avg_cost
     FROM assets
     WHERE purchase_cost IS NOT NULL AND purchase_cost > 0
     GROUP BY category_id`
  );
  const avgCostMap = {};
  for (const row of categoryAvgs) {
    avgCostMap[row.category_id] = row.avg_cost;
  }

  const items = [];
  const categoryBreakdown = {};
  const departmentBreakdown = {};

  for (const asset of assets) {
    const purchaseDate = asset.purchase_date ? new Date(asset.purchase_date) : now;
    const ageYears = (now - purchaseDate) / (365.25 * 24 * 60 * 60 * 1000);
    const expectedLife = asset.expected_life_years || asset.cat_life || 5;
    const healthScore = asset.health_score || 100;

    const needsReplacement = ageYears > expectedLife * 0.8 || healthScore < 40;

    if (!needsReplacement) continue;

    const reason = [];
    if (ageYears > expectedLife * 0.8) {
      reason.push(`Age ${ageYears.toFixed(1)}y exceeds 80% of expected life (${expectedLife}y)`);
    }
    if (healthScore < 40) {
      reason.push(`Health score ${healthScore}/100 is below threshold`);
    }

    const avgCost = avgCostMap[asset.category_id] || asset.purchase_cost || 0;
    const estimatedCost = Math.round(avgCost * 1.15); // 15% inflation adjustment

    items.push({
      asset_id: asset.asset_id,
      asset_name: asset.asset_name,
      category: asset.category_name,
      department: asset.department_name,
      assigned_to: asset.assigned_to_name,
      age_years: parseFloat(ageYears.toFixed(1)),
      health_score: healthScore,
      estimated_replacement_cost: estimatedCost,
      reason: reason.join('; '),
    });

    // Aggregate by category
    const cat = asset.category_name || 'Uncategorized';
    categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + estimatedCost;

    // Aggregate by department
    const dept = asset.department_name || 'Unassigned';
    departmentBreakdown[dept] = (departmentBreakdown[dept] || 0) + estimatedCost;
  }

  const totalBudget = items.reduce((sum, item) => sum + item.estimated_replacement_cost, 0);

  // Fiscal year: April to March in India
  const fiscalYear = now.getMonth() >= 3
    ? `${now.getFullYear()}-${now.getFullYear() + 1}`
    : `${now.getFullYear() - 1}-${now.getFullYear()}`;

  return {
    items,
    total_assets_flagged: items.length,
    totalBudget,
    currency: 'INR',
    fiscal_year: fiscalYear,
    breakdown_by_category: categoryBreakdown,
    breakdown_by_department: departmentBreakdown,
  };
}

// ─── Duplicate Detection ─────────────────────────────────────────────────────

export function detectDuplicates() {
  const duplicateSerials = getAll(
    `SELECT serial_number, COUNT(*) as count
     FROM assets
     WHERE serial_number IS NOT NULL AND serial_number != ''
     GROUP BY serial_number
     HAVING count > 1`
  );

  const duplicates = [];

  for (const dup of duplicateSerials) {
    const matchingAssets = getAll(
      `SELECT a.*, c.name as category_name, e.name as assigned_to_name,
              d.name as department_name
       FROM assets a
       LEFT JOIN categories c ON a.category_id = c.id
       LEFT JOIN employees e ON a.assigned_to = e.id
       LEFT JOIN departments d ON a.department_id = d.id
       WHERE a.serial_number = ?`,
      [dup.serial_number]
    );

    duplicates.push({
      serial_number: dup.serial_number,
      count: dup.count,
      assets: matchingAssets.map((a) => ({
        asset_id: a.asset_id,
        asset_name: a.asset_name,
        category: a.category_name,
        department: a.department_name,
        assigned_to: a.assigned_to_name,
        status: a.status,
        purchase_date: a.purchase_date,
      })),
    });
  }

  return duplicates;
}

// ─── Ghost Asset Detection ───────────────────────────────────────────────────

export function detectGhostAssets() {
  const now = new Date();
  const twoYearsAgo = new Date(now);
  twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
  const twoYearsAgoStr = twoYearsAgo.toISOString().split('T')[0];

  // Orphaned assignments — status is assigned but employee is missing or doesn't exist
  const orphaned = getAll(
    `SELECT a.*, c.name as category_name, d.name as department_name
     FROM assets a
     LEFT JOIN categories c ON a.category_id = c.id
     LEFT JOIN departments d ON a.department_id = d.id
     WHERE a.status = 'assigned'
       AND (a.assigned_to IS NULL
            OR a.assigned_to NOT IN (SELECT id FROM employees))`
  );

  // Stale assignments — assigned but no history entry in last 2 years
  const stale = getAll(
    `SELECT a.*, c.name as category_name, d.name as department_name,
            e.name as assigned_to_name
     FROM assets a
     LEFT JOIN categories c ON a.category_id = c.id
     LEFT JOIN departments d ON a.department_id = d.id
     LEFT JOIN employees e ON a.assigned_to = e.id
     WHERE a.status = 'assigned'
       AND a.id NOT IN (
         SELECT DISTINCT asset_id FROM asset_history
         WHERE created_at >= ?
       )`,
    [twoYearsAgoStr]
  );

  // Deduplicate (an asset could appear in both lists)
  const seenIds = new Set();
  const ghosts = [];

  for (const asset of orphaned) {
    if (!seenIds.has(asset.asset_id)) {
      seenIds.add(asset.asset_id);
      ghosts.push({
        asset_id: asset.asset_id,
        asset_name: asset.asset_name,
        category: asset.category_name,
        department: asset.department_name,
        status: asset.status,
        assigned_to_id: asset.assigned_to,
        ghost_reason: 'Assigned to non-existent or null employee',
        purchase_date: asset.purchase_date,
        purchase_cost: asset.purchase_cost,
      });
    }
  }

  for (const asset of stale) {
    if (!seenIds.has(asset.asset_id)) {
      seenIds.add(asset.asset_id);
      ghosts.push({
        asset_id: asset.asset_id,
        asset_name: asset.asset_name,
        category: asset.category_name,
        department: asset.department_name,
        status: asset.status,
        assigned_to: asset.assigned_to_name,
        ghost_reason: 'No activity recorded in the last 2 years',
        purchase_date: asset.purchase_date,
        purchase_cost: asset.purchase_cost,
      });
    }
  }

  return ghosts;
}

// ─── AI Insights ─────────────────────────────────────────────────────────────

export function getAIInsights() {
  const insights = [];
  const now = new Date();
  const currentYear = now.getFullYear();

  // 1. Total assets and value
  const totalRow = getOne(
    `SELECT COUNT(*) as count, COALESCE(SUM(purchase_cost), 0) as total_value FROM assets`
  );
  insights.push(
    `The organisation manages ${totalRow.count} total assets worth ₹${Number(totalRow.total_value).toLocaleString('en-IN')}.`
  );

  // 2. Assets past expected life
  const pastLife = getAll(
    `SELECT a.asset_id, a.purchase_date, COALESCE(a.expected_life_years, c.expected_life_years, 5) as exp_life
     FROM assets a
     LEFT JOIN categories c ON a.category_id = c.id
     WHERE a.status IN ('assigned', 'available') AND a.purchase_date IS NOT NULL`
  );
  let pastLifeCount = 0;
  for (const a of pastLife) {
    const age = (now - new Date(a.purchase_date)) / (365.25 * 24 * 60 * 60 * 1000);
    if (age > a.exp_life) pastLifeCount++;
  }
  insights.push(
    `${pastLifeCount} asset(s) have exceeded their expected lifespan and may need replacement.`
  );

  // 3. Department with highest average asset age
  const deptAges = getAll(
    `SELECT d.name as dept, AVG(
       CAST((julianday('now') - julianday(a.purchase_date)) / 365.25 AS REAL)
     ) as avg_age
     FROM assets a
     JOIN departments d ON a.department_id = d.id
     WHERE a.purchase_date IS NOT NULL
     GROUP BY d.name
     ORDER BY avg_age DESC
     LIMIT 1`
  );
  if (deptAges.length > 0) {
    insights.push(
      `${deptAges[0].dept} has the highest average asset age at ${parseFloat(deptAges[0].avg_age).toFixed(1)} years.`
    );
  }

  // 4. Category with most assets
  const topCategory = getOne(
    `SELECT c.name, COUNT(*) as count
     FROM assets a
     JOIN categories c ON a.category_id = c.id
     GROUP BY c.name
     ORDER BY count DESC
     LIMIT 1`
  );
  if (topCategory) {
    insights.push(
      `"${topCategory.name}" is the largest asset category with ${topCategory.count} assets.`
    );
  }

  // 5. Percentage under warranty
  const warrantyStats = getOne(
    `SELECT
       COUNT(*) as total,
       SUM(CASE WHEN warranty_expiry IS NOT NULL AND warranty_expiry >= date('now') THEN 1 ELSE 0 END) as under_warranty
     FROM assets`
  );
  const warrantyPct = warrantyStats.total > 0
    ? ((warrantyStats.under_warranty / warrantyStats.total) * 100).toFixed(1)
    : 0;
  insights.push(
    `${warrantyPct}% of assets are currently under warranty (${warrantyStats.under_warranty} out of ${warrantyStats.total}).`
  );

  // 6. Average health score
  const avgHealth = getOne(
    `SELECT AVG(health_score) as avg_health FROM assets WHERE health_score IS NOT NULL`
  );
  if (avgHealth && avgHealth.avg_health != null) {
    insights.push(
      `The average health score across all monitored assets is ${parseFloat(avgHealth.avg_health).toFixed(1)}/100.`
    );
  }

  // 7. Assets needing replacement
  const replacements = getReplacementRecommendations();
  const highUrgency = replacements.filter((r) => r.replacement_urgency_score > 60);
  insights.push(
    `${highUrgency.length} asset(s) are flagged with high or critical replacement urgency.`
  );

  // 8. Department with best/worst health scores
  const deptHealth = getAll(
    `SELECT d.name as dept, AVG(a.health_score) as avg_health
     FROM assets a
     JOIN departments d ON a.department_id = d.id
     WHERE a.health_score IS NOT NULL
     GROUP BY d.name
     ORDER BY avg_health DESC`
  );
  if (deptHealth.length >= 2) {
    const best = deptHealth[0];
    const worst = deptHealth[deptHealth.length - 1];
    insights.push(
      `${best.dept} has the best average health score (${parseFloat(best.avg_health).toFixed(1)}) while ${worst.dept} has the lowest (${parseFloat(worst.avg_health).toFixed(1)}).`
    );
  } else if (deptHealth.length === 1) {
    insights.push(
      `${deptHealth[0].dept} has an average health score of ${parseFloat(deptHealth[0].avg_health).toFixed(1)}.`
    );
  }

  // 9. Total maintenance cost this year
  const maintCost = getOne(
    `SELECT COALESCE(SUM(cost), 0) as total_cost
     FROM maintenance_records
     WHERE scheduled_date >= ?`,
    [`${currentYear}-01-01`]
  );
  insights.push(
    `Total maintenance expenditure this year is ₹${Number(maintCost.total_cost).toLocaleString('en-IN')}.`
  );

  // 10. Busiest month for purchases
  const busiestMonth = getOne(
    `SELECT strftime('%m', purchase_date) as month, COUNT(*) as count
     FROM assets
     WHERE purchase_date IS NOT NULL
     GROUP BY month
     ORDER BY count DESC
     LIMIT 1`
  );
  if (busiestMonth) {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthName = monthNames[parseInt(busiestMonth.month) - 1] || busiestMonth.month;
    insights.push(
      `${monthName} is historically the busiest month for asset procurement with ${busiestMonth.count} purchases.`
    );
  }

  // 11. Vendor with most assets
  const topVendor = getOne(
    `SELECT vendor, COUNT(*) as count
     FROM assets
     WHERE vendor IS NOT NULL AND vendor != ''
     GROUP BY vendor
     ORDER BY count DESC
     LIMIT 1`
  );
  if (topVendor) {
    insights.push(
      `"${topVendor.vendor}" is the top vendor/brand with ${topVendor.count} assets in the inventory.`
    );
  }

  // 12. Assigned vs available ratio
  const statusCounts = getAll(
    `SELECT status, COUNT(*) as count FROM assets GROUP BY status`
  );
  const statusMap = {};
  for (const row of statusCounts) {
    statusMap[row.status] = row.count;
  }
  const assigned = statusMap['assigned'] || 0;
  const available = statusMap['available'] || 0;
  insights.push(
    `Currently ${assigned} assets are assigned and ${available} are available (ratio ${available > 0 ? (assigned / available).toFixed(1) : 'N/A'}:1).`
  );

  // 13. Assets with no maintenance in 2+ years
  const twoYearsAgo = new Date(now);
  twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
  const noMaintenance = getOne(
    `SELECT COUNT(*) as count FROM assets
     WHERE status IN ('assigned', 'available')
       AND id NOT IN (
         SELECT DISTINCT asset_id FROM maintenance_records
         WHERE scheduled_date >= ?
       )`,
    [twoYearsAgo.toISOString().split('T')[0]]
  );
  insights.push(
    `${noMaintenance.count} asset(s) have not had any recorded maintenance in over 2 years.`
  );

  // 14. Estimated budget for replacements
  const budget = getBudgetPrediction();
  insights.push(
    `Estimated replacement budget needed for FY ${budget.fiscal_year} is ₹${budget.totalBudget.toLocaleString('en-IN')} covering ${budget.total_assets_flagged} asset(s).`
  );

  return insights;
}
