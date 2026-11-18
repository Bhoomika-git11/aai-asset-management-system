import { runQuery, getAll, getOne, saveDb } from '../config/database.js';
import { ensureViewerCredentials } from './assetController.js';
import { startBackgroundImport } from './importController.js';
import bcrypt from 'bcryptjs';

let sseClients = [];

// Helper to broadcast to all SSE clients
export function broadcastSSE(data) {
  const payload = typeof data === 'string' ? data : JSON.stringify(data);
  for (const client of sseClients) {
    try {
      client.write(`data: ${payload}\n\n`);
    } catch (err) {
      console.error('SSE send error:', err);
    }
  }
}

/**
 * Submit a new approval request (Manager / Admin)
 */
export async function createApproval(req, res) {
  try {
    const { request_type, payload } = req.body;

    if (!request_type || !payload) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'request_type and payload are required'
      });
    }

    // Get requester full name
    const requester = getOne('SELECT full_name FROM users WHERE id = ?', [req.user.id]);
    const requesterName = requester ? requester.full_name : 'Unknown';

    const payloadStr = typeof payload === 'string' ? payload : JSON.stringify(payload);

    const result = runQuery(
      `INSERT INTO approvals (request_type, requested_by, requested_by_name, role, payload, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'pending', datetime('now'))`,
      [request_type, req.user.id, requesterName, req.user.role, payloadStr]
    );

    saveDb();

    // Broadcast update
    const pendingCountRow = getOne("SELECT COUNT(*) as count FROM approvals WHERE status = 'pending'");
    broadcastSSE({ type: 'create', pendingCount: pendingCountRow ? pendingCountRow.count : 0 });

    const newApproval = getOne('SELECT * FROM approvals WHERE id = ?', [result.lastInsertRowid]);

    return res.status(201).json({
      success: true,
      data: newApproval,
      message: 'Request submitted successfully — awaiting admin approval.'
    });
  } catch (error) {
    console.error('Create approval error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error while submitting approval'
    });
  }
}

/**
 * Get approvals list (Admins see all; Managers/Viewers see only theirs)
 */
export async function getApprovals(req, res) {
  try {
    let query = 'SELECT * FROM approvals';
    const params = [];

    if (req.user.role !== 'admin') {
      query += ' WHERE requested_by = ?';
      params.push(req.user.id);
    }

    query += ' ORDER BY created_at DESC';

    const list = getAll(query, params);

    // Map payload JSON strings back to objects
    const formatted = list.map(item => {
      try {
        const parsedPayload = JSON.parse(item.payload);
        let conflict = null;
        if (item.request_type === 'new_asset' && parsedPayload.assign_now) {
          const email = parsedPayload.assigned_to_email ? parsedPayload.assigned_to_email.trim().toLowerCase() : '';
          if (email) {
            const existing = getOne('SELECT name, phone FROM employees WHERE LOWER(email) = ?', [email]);
            if (existing) {
              const cleanExistingPhone = existing.phone ? existing.phone.trim().replace(/\s+/g, '') : '';
              const cleanNewPhone = parsedPayload.assigned_to_mobile ? parsedPayload.assigned_to_mobile.trim().replace(/\s+/g, '') : '';
              if (cleanExistingPhone && cleanNewPhone && cleanExistingPhone !== cleanNewPhone) {
                conflict = {
                  type: 'mobile_mismatch',
                  existingMobile: existing.phone,
                  newMobile: parsedPayload.assigned_to_mobile,
                  employeeName: existing.name
                };
              }
            }
          }
        }
        return { ...item, payload: parsedPayload, conflict };
      } catch (err) {
        return item;
      }
    });

    return res.status(200).json({
      success: true,
      data: formatted,
      message: 'Approvals retrieved successfully'
    });
  } catch (error) {
    console.error('Get approvals error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error while retrieving approvals'
    });
  }
}

/**
 * Review an approval (Admin only: approve/reject)
 */
export async function reviewApproval(req, res) {
  try {
    const { id } = req.params;
    const { status, admin_note } = req.body; // 'approved' | 'rejected'

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        data: null,
        message: 'Access denied: Admin role required'
      });
    }

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: "Status must be 'approved' or 'rejected'"
      });
    }

    const approval = getOne('SELECT * FROM approvals WHERE id = ?', [id]);
    if (!approval) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Approval request not found'
      });
    }

    if (approval.status !== 'pending') {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'This approval request has already been reviewed'
      });
    }

    // Process approval
    if (status === 'approved') {
      const payload = JSON.parse(approval.payload);

      if (approval.request_type === 'new_asset') {
        const {
          asset_name, name, serial_number, brand, model,
          category_id, department_id, assigned_to, status: assetStatus,
          purchase_date, purchase_cost, warranty_expiry,
          health_score, room_number, floor, building, installation_date,
          photo_url, remarks, printer, scanner, ups, expected_life_years,
          subcategory, mac_address, ip_address, operating_system, os,
          ram, storage, processor, invoice_number, invoice, vendor,
          assign_now, assigned_to_name, assigned_to_email, assigned_to_mobile
        } = payload;

        const finalAssetName = asset_name || name;
        const year = new Date().getFullYear();
        const code = brand ? brand.substring(0,3).toUpperCase() : 'AST';
        const randVal = Math.floor(1000 + Math.random() * 9000);
        const finalAssetId = payload.asset_id || `AAI/${code}/${year}/${randVal}`;

        // Check duplicate
        const existing = getOne('SELECT id FROM assets WHERE asset_id = ?', [finalAssetId]);
        if (!existing) {
          const finalOS = operating_system || os || null;
          const finalInvoice = invoice_number || invoice || null;
          const finalRemarks = remarks || payload.notes || null;
          const finalHealth = health_score !== undefined ? health_score : 100;
          const finalExpectedLife = expected_life_years || 5;

          let finalAssignedTo = assigned_to || null;
          let finalStatus = assetStatus || 'available';

          if (assign_now && assigned_to_email) {
            const email = assigned_to_email.trim().toLowerCase();
            let emp = getOne('SELECT id, phone, user_id FROM employees WHERE LOWER(email) = ?', [email]);
            if (emp) {
              finalAssignedTo = emp.id;
              const cleanExistingPhone = emp.phone ? emp.phone.trim().replace(/\s+/g, '') : '';
              const cleanNewPhone = assigned_to_mobile ? assigned_to_mobile.trim().replace(/\s+/g, '') : '';
              if (cleanExistingPhone !== cleanNewPhone) {
                // Update phone in employees table
                runQuery('UPDATE employees SET phone = ?, updated_at = datetime(\'now\') WHERE id = ?', [assigned_to_mobile, emp.id]);
                // If update_password_on_conflict is true, update the hashed and plain credentials
                if (req.body.update_password_on_conflict) {
                  const salt = bcrypt.genSaltSync(12);
                  const passwordHash = bcrypt.hashSync(assigned_to_mobile, salt);
                  if (emp.user_id) {
                    runQuery('UPDATE users SET password_hash = ?, password_plain = ? WHERE id = ?', [passwordHash, assigned_to_mobile, emp.user_id]);
                  }
                }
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
              room_number || null, floor || null, building || null, installation_date || null, null, null,
              photo_url || null, finalRemarks, printer || null, scanner || null, ups || null
            ]
          );

          const createdAsset = getOne('SELECT id FROM assets WHERE asset_id = ?', [finalAssetId]);
          if (createdAsset) {
            runQuery(
              `INSERT INTO asset_history (asset_id, event_type, description, performed_by, created_at)
               VALUES (?, 'purchased', 'Asset added via manager request approval', ?, datetime('now'))`,
              [createdAsset.id, req.user.id]
            );
            if (finalAssignedTo) {
              ensureViewerCredentials(finalAssignedTo);
            }
          }
        }
      } else if (approval.request_type === 'import_batch') {
        const { job_id } = payload;
        if (job_id) {
          runQuery("UPDATE import_jobs SET status = 'pending' WHERE id = ?", [job_id]);
          startBackgroundImport(job_id);
        }
      } else if (approval.request_type === 'new_user') {
        const {
          employee_id, name, email, phone, designation, department_id,
          date_of_joining, joining_date, location, office_location, room_number, floor, building
        } = payload;

        const finalJoining = joining_date || date_of_joining || null;
        const finalLoc = office_location || location || null;

        // Check duplicate
        const existing = getOne('SELECT id FROM employees WHERE employee_id = ?', [employee_id]);
        if (!existing) {
          runQuery(
            `INSERT INTO employees (employee_id, name, email, phone, designation, department_id, joining_date, office_location, room_number, floor, building, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
            [employee_id, name, email || null, phone || null, designation || null, department_id || null, finalJoining, finalLoc, room_number || null, floor || null, building || null]
          );
        }
      }
    }

    // Update approval request
    runQuery(
      `UPDATE approvals
       SET status = ?, admin_note = ?, reviewed_at = datetime('now'), reviewed_by = ?
       WHERE id = ?`,
      [status, admin_note || null, req.user.id, id]
    );

    saveDb();

    // Broadcast SSE update
    const pendingCountRow = getOne("SELECT COUNT(*) as count FROM approvals WHERE status = 'pending'");
    broadcastSSE({ type: 'review', id, status, pendingCount: pendingCountRow ? pendingCountRow.count : 0 });

    return res.status(200).json({
      success: true,
      data: null,
      message: `Request successfully ${status}`
    });
  } catch (error) {
    console.error('Review approval error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error while reviewing approval request'
    });
  }
}

/**
 * SSE Real-time connection endpoint
 */
export function realtimeSSE(req, res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no' // Prevent proxy buffering
  });

  res.write('data: {"type": "ping"}\n\n');

  sseClients.push(res);

  req.on('close', () => {
    sseClients = sseClients.filter(c => c !== res);
  });
}
