import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';
import { runQuery, getAll, getOne, saveDb } from '../config/database.js';
import { ensureViewerCredentials } from './assetController.js';
import { broadcastSSE } from './approvalController.js';

// Helper to normalize serial number
export function normalizeSerial(serial) {
  if (serial === null || serial === undefined) return null;
  const s = String(serial).trim().toUpperCase().replace(/\s+/g, ' ').replace(/[*'"]/g, '');
  const placeHolders = [
    'N/A', 'NA', '-', 'NONE', 'NIL', 'LAPTOP', 'NO SERIAL NO.', 
    'NO SERIAL NO', 'NO SERIAL', 'NULL', 'UNDEFINED', 'NO', 'N.A.'
  ];
  if (placeHolders.includes(s) || s === '') {
    return null;
  }
  return s;
}

// Get value from ExcelJS cell (handling formulas and rich text)
function getCellValue(cell) {
  if (cell === null || cell === undefined) return null;
  if (typeof cell === 'object') {
    if (cell.result !== undefined) return cell.result;
    if (cell.richText !== undefined) {
      return cell.richText.map(t => t.text).join('');
    }
    if (cell.text !== undefined) return cell.text;
  }
  return cell;
}

// Generate collision-free employee ID
function generateUniqueEmployeeId() {
  let employeeId;
  let isUnique = false;
  while (!isUnique) {
    employeeId = 'EMP-' + Math.floor(100000 + Math.random() * 900000);
    const existing = getOne('SELECT id FROM employees WHERE employee_id = ?', [employeeId]);
    if (!existing) {
      isUnique = true;
    }
  }
  return employeeId;
}

// Generate unique asset ID with dynamic offsets if conflict exists
function generateUniqueAssetId(categoryId) {
  let prefix = 'AAI-AST';
  if (categoryId === 1) prefix = 'AAI-DESK';
  else if (categoryId === 3) prefix = 'AAI-PRN';
  else if (categoryId === 5) prefix = 'AAI-SCN';
  else if (categoryId === 6) prefix = 'AAI-UPS';

  let isUnique = false;
  let seqOffset = 0;
  let assetId = '';
  while (!isUnique) {
    const assetCount = getOne('SELECT COUNT(*) as count FROM assets WHERE category_id = ?', [categoryId]);
    const seq = String((assetCount ? assetCount.count : 0) + 1 + seqOffset).padStart(6, '0');
    assetId = `${prefix}-${seq}`;
    const existing = getOne('SELECT id FROM assets WHERE asset_id = ?', [assetId]);
    if (!existing) {
      isUnique = true;
    } else {
      seqOffset++;
    }
  }
  return assetId;
}

// Preview Uploaded Excel file (Sheets, row counts, headers, and classifications)
export async function previewImport(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const filepath = req.file.path;
    const filename = req.file.originalname;

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filepath);

    const sheets = [];

    workbook.worksheets.forEach((worksheet) => {
      // Find the first row with values to treat as headers
      let headers = [];
      let rowCount = 0;

      worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
        rowCount++;
        if (headers.length === 0 && rowNumber <= 5) {
          headers = Array.isArray(row.values) ? row.values.slice(1).map(h => String(getCellValue(h) || '').trim()) : [];
        }
      });

      if (rowCount === 0) return; // Skip empty sheets

      const cleanSheetName = worksheet.name.toLowerCase();
      let detectedType = 'combined'; // default
      let detectedCategory = 1; // default Desktop

      // Classify category by sheet name
      if (cleanSheetName.includes('pc') || cleanSheetName.includes('desktop') || cleanSheetName.includes('cpu') || cleanSheetName.includes('hp') || cleanSheetName.includes('z640') || cleanSheetName.includes('workstation') || cleanSheetName.includes('rhq')) {
        detectedCategory = 1;
      } else if (cleanSheetName.includes('mono') || cleanSheetName.includes('printer') || cleanSheetName.includes('mfp') || cleanSheetName.includes('a3') || cleanSheetName.includes('a4') || cleanSheetName.includes('canon')) {
        detectedCategory = 3;
      } else if (cleanSheetName.includes('scanner')) {
        detectedCategory = 5;
      } else if (cleanSheetName.includes('ups')) {
        detectedCategory = 6;
      }

      // Check if it looks like a device registry sheet or combined sheet based on headers
      const cleanHeaders = headers.map(h => h.toLowerCase().replace(/[\s_\/]/g, '').replace(/\./g, ''));
      const hasCpu = cleanHeaders.some(h => h.includes('cpu') || h.includes('desktop') || h.includes('computer'));
      const hasPrinter = cleanHeaders.some(h => h.includes('printer') || h.includes('mfp') || h.includes('canon'));
      const hasScanner = cleanHeaders.some(h => h.includes('scanner'));
      const hasUps = cleanHeaders.some(h => h.includes('ups'));

      let deviceMatchesCount = 0;
      if (hasCpu) deviceMatchesCount++;
      if (hasPrinter) deviceMatchesCount++;
      if (hasScanner) deviceMatchesCount++;
      if (hasUps) deviceMatchesCount++;

      // If sheet name clearly matches a single type and there is only 1 device type match or name has printer/ups/scanner
      if (deviceMatchesCount === 1 || cleanSheetName.includes('printer') || cleanSheetName.includes('ups') || cleanSheetName.includes('scanner')) {
        detectedType = 'device';
      } else {
        detectedType = 'combined';
      }

      sheets.push({
        name: worksheet.name,
        rowCount,
        headers,
        detectedType,
        detectedCategory
      });
    });

    return res.status(200).json({
      success: true,
      filepath,
      filename,
      sheets
    });
  } catch (error) {
    console.error('Preview import error:', error);
    return res.status(500).json({ success: false, message: 'Failed to preview Excel file structure' });
  }
}

// Start Background Job
export async function startImport(req, res) {
  try {
    const { filepath, filename, sheet_configs, on_duplicate_serial } = req.body;

    if (!filepath || !sheet_configs || !Array.isArray(sheet_configs)) {
      return res.status(400).json({ success: false, message: 'Filepath and sheet configurations are required' });
    }

    if (req.user.role === 'manager') {
      // Save import job as awaiting approval
      const jobResult = runQuery(
        `INSERT INTO import_jobs (filename, filepath, status, total_rows, processed_rows, on_duplicate_serial, sheet_configs, created_at)
         VALUES (?, ?, 'awaiting_approval', 0, 0, ?, ?, datetime('now'))`,
        [filename, filepath, on_duplicate_serial || 'flag', JSON.stringify(sheet_configs)]
      );
      saveDb();

      // Submit for admin approval
      const approvalPayload = JSON.stringify({
        job_id: jobResult.lastInsertRowid,
        filename,
        filepath,
        sheet_configs,
        on_duplicate_serial
      });

      runQuery(
        `INSERT INTO approvals (request_type, requested_by, requested_by_name, role, payload, status, created_at)
         VALUES ('import_batch', ?, ?, ?, ?, 'pending', datetime('now'))`,
        [req.user.id, req.user.full_name, req.user.role, approvalPayload]
      );
      saveDb();

      // Broadcast update
      const pendingCountRow = getOne("SELECT COUNT(*) as count FROM approvals WHERE status = 'pending'");
      try {
        broadcastSSE({ type: 'create', pendingCount: pendingCountRow ? pendingCountRow.count : 0 });
      } catch (sseErr) {
        console.error('SSE broadcast error:', sseErr);
      }

      return res.status(202).json({
        success: true,
        message: 'Import job submitted for administrative review.'
      });
    }

    // Admins execute immediately
    const jobResult = runQuery(
      `INSERT INTO import_jobs (filename, filepath, status, total_rows, processed_rows, on_duplicate_serial, sheet_configs, created_at)
       VALUES (?, ?, 'pending', 0, 0, ?, ?, datetime('now'))`,
      [filename, filepath, on_duplicate_serial || 'flag', JSON.stringify(sheet_configs)]
    );
    saveDb();

    const jobId = jobResult.lastInsertRowid;
    
    // Start background process asynchronously
    startBackgroundImport(jobId);

    return res.status(202).json({
      success: true,
      jobId,
      message: 'Background import job initialized successfully.'
    });
  } catch (error) {
    console.error('Start import error:', error);
    return res.status(500).json({ success: false, message: 'Failed to start import job' });
  }
}

// Get Job Status
export async function getJobStatus(req, res) {
  try {
    const { jobId } = req.params;
    const job = getOne('SELECT id, status, total_rows, processed_rows, error_message FROM import_jobs WHERE id = ?', [jobId]);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Import job not found' });
    }
    return res.status(200).json({ success: true, data: job });
  } catch (error) {
    console.error('Get job status error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve job status' });
  }
}

// Get Job Summary
export async function getJobSummary(req, res) {
  try {
    const { jobId } = req.params;
    const job = getOne('SELECT * FROM import_jobs WHERE id = ?', [jobId]);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Import job not found' });
    }

    const conflicts = getAll('SELECT * FROM import_conflicts WHERE job_id = ?', [jobId]);
    const logs = getAll('SELECT * FROM import_logs WHERE job_id = ? ORDER BY id ASC', [jobId]);

    return res.status(200).json({
      success: true,
      data: {
        job,
        conflicts,
        logs
      }
    });
  } catch (error) {
    console.error('Get job summary error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve job summary' });
  }
}

// Get Job Downloadable CSV Report
export async function getJobReport(req, res) {
  try {
    const { jobId } = req.params;
    const logs = getAll('SELECT sheet_name, row_number, level, message FROM import_logs WHERE job_id = ?', [jobId]);

    const lines = ['Sheet,Row,Type,Message'];
    logs.forEach(log => {
      lines.push(`"${log.sheet_name || ''}",${log.row_number || ''},"${log.level || ''}","${(log.message || '').replace(/"/g, '""')}"`);
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=Import_Report_${jobId}.csv`);
    return res.status(200).send(lines.join('\n'));
  } catch (error) {
    console.error('Get job report error:', error);
    return res.status(500).json({ success: false, message: 'Failed to generate report' });
  }
}

// Resolve Duplicate Serial Conflict
export async function resolveConflict(req, res) {
  try {
    const { conflictId } = req.params;
    const { action } = req.body; // 'reassign' | 'merge' | 'ignore'

    if (!['reassign', 'merge', 'ignore'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Invalid resolution action' });
    }

    const conflict = getOne('SELECT * FROM import_conflicts WHERE id = ?', [conflictId]);
    if (!conflict) {
      return res.status(404).json({ success: false, message: 'Conflict not found' });
    }

    if (conflict.resolved === 1) {
      return res.status(400).json({ success: false, message: 'Conflict is already resolved' });
    }

    const existingAsset = getOne('SELECT * FROM assets WHERE id = ? OR asset_id = ?', [conflict.existing_asset_id, conflict.existing_asset_id]);
    
    if (!existingAsset && action !== 'ignore') {
      return res.status(404).json({ success: false, message: 'Existing conflicting asset could not be found' });
    }

    // 1. Resolve employee
    let employee = null;
    if (conflict.employee_email) {
      employee = getOne('SELECT id FROM employees WHERE LOWER(email) = ?', [conflict.employee_email.trim().toLowerCase()]);
    }
    if (!employee && conflict.employee_name) {
      const room = (conflict.employee_room || '').toLowerCase().trim();
      const desg = (conflict.employee_designation || '').toLowerCase().trim();
      if (room && desg) {
        employee = getOne('SELECT id FROM employees WHERE LOWER(name) = ? AND LOWER(room_number) = ? AND LOWER(designation) = ?', [conflict.employee_name.trim().toLowerCase(), room, desg]);
      }
      if (!employee) {
        employee = getOne('SELECT id FROM employees WHERE LOWER(name) = ?', [conflict.employee_name.trim().toLowerCase()]);
      }
    }

    let empId = employee ? employee.id : null;
    if (!empId && conflict.employee_name) {
      const newEmpId = generateUniqueEmployeeId();
      runQuery(
        `INSERT INTO employees (employee_id, name, email, phone, designation, room_number, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
        [newEmpId, conflict.employee_name, conflict.employee_email || null, conflict.employee_phone || null, conflict.employee_designation || 'Staff', conflict.employee_room || 'Main Room']
      );
      const newEmp = getOne('SELECT id FROM employees WHERE employee_id = ?', [newEmpId]);
      empId = newEmp ? newEmp.id : null;
    }

    // Fetch default department if needed
    let defaultDept = getOne('SELECT id FROM departments WHERE name = "IT Department"');
    const deptId = defaultDept ? defaultDept.id : 1;

    if (action === 'reassign') {
      // Reassign ownership
      runQuery(
        `UPDATE assets SET assigned_to = ?, room_number = ?, status = 'assigned', updated_at = datetime('now') WHERE id = ?`,
        [empId, conflict.employee_room || existingAsset.room_number, existingAsset.id]
      );
      runQuery(
        `INSERT INTO asset_history (asset_id, event_type, description, performed_by, from_employee, to_employee, created_at)
         VALUES (?, 'assigned', 'Asset reassigned via conflict resolution', ?, ?, ?, datetime('now'))`,
        [existingAsset.id, req.user.id, existingAsset.assigned_to, empId]
      );
    } else if (action === 'merge') {
      // Merge details and update ownership
      runQuery(
        `UPDATE assets SET 
          brand = COALESCE(?, brand),
          model = COALESCE(?, model),
          asset_name = COALESCE(?, asset_name),
          assigned_to = ?,
          room_number = COALESCE(?, room_number),
          status = 'assigned',
          updated_at = datetime('now')
         WHERE id = ?`,
        [conflict.brand, conflict.model, conflict.asset_name, empId, conflict.employee_room, existingAsset.id]
      );
      runQuery(
        `INSERT INTO asset_history (asset_id, event_type, description, performed_by, from_employee, to_employee, created_at)
         VALUES (?, 'updated', 'Asset details merged and reassigned via conflict resolution', ?, ?, ?, datetime('now'))`,
        [existingAsset.id, req.user.id, existingAsset.assigned_to, empId]
      );
    } else if (action === 'ignore') {
      // Ignore: create duplicate asset
      const assetId = generateUniqueAssetId(conflict.asset_category_id);
      runQuery(
        `INSERT INTO assets (
          asset_id, asset_name, category_id, brand, model, serial_number, 
          status, assigned_to, department_id, room_number, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'assigned', ?, ?, ?, datetime('now'), datetime('now'))`,
        [assetId, conflict.asset_name, conflict.asset_category_id, conflict.brand || 'Generic', conflict.model || 'Model', conflict.serial_number, empId, deptId, conflict.employee_room || 'Main Room']
      );
      const newAsset = getOne('SELECT id FROM assets WHERE asset_id = ?', [assetId]);
      if (newAsset) {
        runQuery(
          `INSERT INTO asset_history (asset_id, event_type, description, performed_by, created_at)
           VALUES (?, 'purchased', 'Asset created during duplicate conflict override', ?, datetime('now'))`,
          [newAsset.id, req.user.id]
        );
      }
    }

    if (empId) {
      ensureViewerCredentials(empId);
    }

    // Mark conflict resolved
    runQuery(
      `UPDATE import_conflicts SET 
        resolved = 1, 
        resolution_action = ?, 
        resolved_at = datetime('now'), 
        resolved_by = ? 
       WHERE id = ?`,
      [action, req.user.id, conflictId]
    );

    saveDb();

    return res.status(200).json({ success: true, message: `Conflict successfully resolved using ${action}` });
  } catch (error) {
    console.error('Resolve conflict error:', error);
    return res.status(500).json({ success: false, message: 'Failed to resolve duplicate serial conflict' });
  }
}

// Background Worker logic
export async function startBackgroundImport(jobId) {
  // Run asynchronously
  setImmediate(async () => {
    let job = getOne('SELECT * FROM import_jobs WHERE id = ?', [jobId]);
    if (!job) return;

    let filepath = job.filepath;

    try {
      // Update status to processing
      runQuery("UPDATE import_jobs SET status = 'processing', updated_at = datetime('now') WHERE id = ?", [jobId]);
      saveDb();

      const sheetConfigs = JSON.parse(job.sheet_configs);
      const onDuplicate = job.on_duplicate_serial || 'flag';

      // 1. First pass: count total rows to set progress bar correctly
      let totalRows = 0;
      const countWorkbook = new ExcelJS.Workbook();
      await countWorkbook.xlsx.readFile(filepath);

      countWorkbook.worksheets.forEach((ws) => {
        const config = sheetConfigs.find(s => s.name === ws.name);
        if (config && config.import) {
          // Count rows excluding header
          totalRows += Math.max(0, ws.rowCount - 1);
        }
      });

      runQuery("UPDATE import_jobs SET total_rows = ? WHERE id = ?", [totalRows, jobId]);
      saveDb();

      // Pre-load default department
      let defaultDept = getOne('SELECT id FROM departments WHERE name = "IT Department"');
      if (!defaultDept) {
        runQuery('INSERT INTO departments (name) VALUES ("IT Department")');
        defaultDept = getOne('SELECT id FROM departments WHERE name = "IT Department"');
      }
      const defaultDeptId = defaultDept ? defaultDept.id : 1;

      // Tracking variables
      let processedRows = 0;
      let insertedCount = 0;
      let updatedCount = 0;
      let flaggedCount = 0;
      let skippedCount = 0;

      // Map to track serials processed IN THIS JOB (to merge duplicates in the same workbook)
      const processedSerialsInJob = new Map(); // normalizedSerial -> databaseAssetId

      // 2. Second pass: Load workbook and process worksheets row-by-row
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.readFile(filepath);

      for (const config of sheetConfigs) {
        if (!config || !config.import) continue;

        const worksheet = workbook.getWorksheet(config.name);
        if (!worksheet) continue;

        const sheetName = worksheet.name;
        let headers = null;
        let lastEmployeeInfo = null; // tracking for continuation rows
        let rowNum = 0;

        // Start transaction for this worksheet
        runQuery('BEGIN TRANSACTION');

        worksheet.eachRow({ includeEmpty: true }, (row, worksheetRowNum) => {
          rowNum = worksheetRowNum;
          if (rowNum === 1) {
            // First row contains headers
            headers = Array.isArray(row.values) ? row.values.slice(1).map(h => String(getCellValue(h) || '').trim()) : [];
            return;
          }

          // Build row object
          const rowObj = {};
          let rowHasAnyValue = false;
          for (let i = 0; i < headers.length; i++) {
            const h = headers[i];
            const rawVal = row.values[i + 1];
            const val = getCellValue(rawVal);
            rowObj[h] = val;
            if (val !== null && val !== undefined && String(val).trim() !== '') {
              rowHasAnyValue = true;
            }
          }

          processedRows++;

          // Skip completely empty spreadsheet rows
          if (!rowHasAnyValue) {
            skippedCount++;
            return;
          }

          try {
            // Normalize fuzzy keys
            const norm = {};
            Object.keys(rowObj).forEach((key) => {
              const cleanKey = key.trim().toLowerCase().replace(/[\s_\/]/g, '').replace(/\./g, '');
              norm[cleanKey] = rowObj[key];
            });

            // Extract basic fields
            let name = norm.assignedtoname || norm.name || norm.employeename || norm.employeeName;
            const email = norm.assignedtoemail || norm.email || norm.employeeemail || norm.employeeEmail;
            const phone = norm.assignedtomobile || norm.mobile || norm.employeephone || norm.phone || norm.employeePhone;
            const degn = norm.degn || norm.designation || 'Staff';
            const roomno = norm.roomno || norm.roomnumber || 'Main Room';

            const hasName = name && typeof name === 'string' && name.trim();

            // Continuation row check
            if (!hasName) {
              // Row lacks employee name. Does it look like a continuation row?
              const hasDeviceFields = norm.cpumake || norm.cpuserialno || norm.cpuserialnumber || 
                                      norm.printermake || norm.printerserialno || norm.printerserialnumber ||
                                      norm.scannermake || norm.scannerserialno || norm.scannerserialnumber ||
                                      norm.upsmakemodel || norm.upsmodel || norm.upsserialno || norm.upsserialnumber ||
                                      norm.serialno || norm.serialnumber || norm.make || norm.brand;

              if (hasDeviceFields && lastEmployeeInfo) {
                // Continuation! Forward-fill employee info
                name = lastEmployeeInfo.name;
                norm.assignedtoemail = lastEmployeeInfo.email;
                norm.assignedtomobile = lastEmployeeInfo.phone;
                norm.degn = lastEmployeeInfo.designation;
                norm.roomno = lastEmployeeInfo.room_number;
                
                runQuery(
                  `INSERT INTO import_logs (job_id, sheet_name, row_number, level, message, raw_row_data)
                   VALUES (?, ?, ?, 'info', ?, ?)`,
                  [jobId, sheetName, rowNum, `Assumed continuation row for employee '${name}'`, JSON.stringify(rowObj)]
                );
              } else {
                // Truly skip
                skippedCount++;
                runQuery(
                  `INSERT INTO import_logs (job_id, sheet_name, row_number, level, message, raw_row_data)
                   VALUES (?, ?, ?, 'skip', 'Row lacks employee name and cannot be auto-filled, skipped.', ?)`,
                  [jobId, sheetName, rowNum, JSON.stringify(rowObj)]
                );
                return;
              }
            } else {
              // Valid employee name present. Update lastEmployeeInfo.
              lastEmployeeInfo = {
                name: name.trim(),
                email: email ? String(email).trim().toLowerCase() : null,
                phone: phone ? String(phone).trim() : null,
                designation: degn,
                room_number: roomno
              };
            }

            // Resolve employee profile using natural key hierarchy
            let employee = null;
            const cleanEmail = email ? String(email).trim().toLowerCase() : '';
            const cleanPhone = phone ? String(phone).trim().replace(/[^\d]/g, '') : '';
            const normName = name.trim().toLowerCase();
            const normRoom = roomno.trim().toLowerCase();
            const normDesg = degn.trim().toLowerCase();

            if (cleanEmail) {
              employee = getOne('SELECT id, employee_id, name, department_id, phone, email FROM employees WHERE LOWER(email) = ?', [cleanEmail]);
            }

            const explicitEmpCode = norm.employeeid || norm.employeecode || norm.empcode || norm.empid;
            if (!employee && explicitEmpCode) {
              const cleanCode = String(explicitEmpCode).trim().toLowerCase();
              if (cleanCode && cleanCode !== 's/no' && cleanCode !== 'sno' && isNaN(parseInt(cleanCode)) || parseInt(cleanCode) > 1000) {
                employee = getOne('SELECT id, employee_id, name, department_id, phone, email FROM employees WHERE LOWER(employee_id) = ?', [cleanCode]);
              }
            }

            if (!employee && cleanPhone && cleanPhone.length >= 10) {
              employee = getOne('SELECT id, employee_id, name, department_id, phone, email FROM employees WHERE REPLACE(REPLACE(phone, "+", ""), " ", "") LIKE ?', [`%${cleanPhone}%`]);
            }

            if (!employee) {
              employee = getOne('SELECT id, employee_id, name, department_id, phone, email FROM employees WHERE LOWER(name) = ? AND LOWER(room_number) = ? AND LOWER(designation) = ?', [normName, normRoom, normDesg]);
              
              if (!employee) {
                employee = getOne('SELECT id, employee_id, name, department_id, phone, email FROM employees WHERE LOWER(name) = ? AND LOWER(room_number) = ?', [normName, normRoom]);
              }

              if (!employee) {
                const countNames = getOne('SELECT COUNT(*) as count FROM employees WHERE LOWER(name) = ?', [normName]);
                if (countNames && countNames.count === 1) {
                  employee = getOne('SELECT id, employee_id, name, department_id, phone, email FROM employees WHERE LOWER(name) = ?', [normName]);
                }
              }
            }

            let empId, deptId;

            if (employee) {
              empId = employee.id;
              deptId = employee.department_id || defaultDeptId;
              
              // Upsert details
              const updates = [];
              const params = [];
              if (degn && degn !== 'Staff') {
                updates.push('designation = ?');
                params.push(degn);
              }
              if (roomno && roomno !== 'Main Room') {
                updates.push('room_number = ?');
                params.push(roomno);
              }
              if (phone) {
                updates.push('phone = COALESCE(phone, ?)');
                params.push(String(phone).trim());
              }
              if (email) {
                updates.push('email = COALESCE(email, ?)');
                params.push(String(email).trim().toLowerCase());
              }
              if (updates.length > 0) {
                params.push(empId);
                runQuery(`UPDATE employees SET ${updates.join(', ')}, updated_at = datetime('now') WHERE id = ?`, params);
              }
            } else {
              // Create new employee
              const newEmpId = generateUniqueEmployeeId();
              runQuery(
                `INSERT INTO employees (employee_id, name, email, phone, designation, department_id, room_number, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
                [newEmpId, name.trim(), email ? String(email).trim().toLowerCase() : null, phone ? String(phone).trim() : null, degn, defaultDeptId, roomno]
              );
              const newEmp = getOne('SELECT id, department_id FROM employees WHERE employee_id = ?', [newEmpId]);
              empId = newEmp ? newEmp.id : null;
              deptId = defaultDeptId;
            }

            if (!empId) {
              throw new Error('Failed to resolve employee identity');
            }

            ensureViewerCredentials(empId);

            // Asset definitions extraction
            const devices = [];

            if (config.type === 'combined') {
              if (norm.cpumake || norm.cpuserialno || norm.cpuserialnumber) {
                devices.push({
                  category_id: 1,
                  subcategory: 'Desktop PC',
                  brand: norm.cpumake || 'Generic',
                  model: norm.cpamodel || norm.cpumodel || 'Model',
                  serial: norm.cpuserialno || norm.cpuserialnumber || null,
                  os: norm.window || norm.operatingsystem || 'Windows 10 Pro',
                  processor: norm.processor || norm.cpumodel || 'Processor',
                  status: norm.status || 'assigned',
                  name: `${norm.cpumake || 'Desktop'} ${norm.cpumodel || ''}`.trim()
                });
              }

              if (norm.printermake || norm.printerserialno || norm.printerserialnumber) {
                devices.push({
                  category_id: 3,
                  subcategory: 'Printer',
                  brand: norm.printermake || 'Generic',
                  model: norm.printermodel || 'Model',
                  serial: norm.printerserialno || norm.printerserialnumber || null,
                  status: norm.status || 'assigned',
                  name: `${norm.printermake || 'Printer'} ${norm.printermodel || ''}`.trim()
                });
              }

              if (norm.scannermake || norm.scannerserialno || norm.scannerserialnumber) {
                devices.push({
                  category_id: 5,
                  subcategory: 'Scanner',
                  brand: norm.scannermake || 'Generic',
                  model: norm.scannermodel || 'Model',
                  serial: norm.scannerserialno || norm.scannerserialnumber || null,
                  status: norm.status || 'assigned',
                  name: `${norm.scannermake || 'Scanner'} ${norm.scannermodel || ''}`.trim()
                });
              }

              if (norm.upsmakemodel || norm.upsmodel || norm.upsserialno || norm.upsserialnumber) {
                devices.push({
                  category_id: 6,
                  subcategory: 'UPS',
                  brand: 'APC',
                  model: norm.upsmakemodel || norm.upsmodel || 'Model',
                  serial: norm.upsserialno || norm.upsserialnumber || null,
                  status: norm.status || 'assigned',
                  name: `UPS ${norm.upsmakemodel || norm.upsmodel || 'APC'}`.trim()
                });
              }
            } else {
              const serial = norm.serialno || norm.serialnumber || norm.serial || norm.scannerserialno || norm.cpuserialno || norm.printerserialno || norm.upsserialno;
              const brand = norm.make || norm.brand || norm.cpumake || norm.printermake || norm.scannermake || 'Generic';
              const model = norm.model || norm.cpumodel || norm.printermodel || norm.scannermodel || norm.upsmodel || 'Model';
              const sub = norm.subcategory || (config.categoryId === 1 ? 'Desktop PC' : config.categoryId === 3 ? 'Printer' : config.categoryId === 5 ? 'Scanner' : 'UPS');
              const os = norm.operatingsystem || norm.os || norm.window || (config.categoryId === 1 ? 'Windows 10 Pro' : null);

              devices.push({
                category_id: config.categoryId,
                subcategory: sub,
                brand,
                model,
                serial,
                os,
                processor: norm.processor || null,
                status: norm.status || 'assigned',
                name: `${brand} ${model}`.trim()
              });
            }

            for (const dev of devices) {
              const normSer = normalizeSerial(dev.serial);

              if (normSer) {
                let existingAsset = null;

                if (processedSerialsInJob.has(normSer)) {
                  const dbAssetId = processedSerialsInJob.get(normSer);
                  existingAsset = getOne('SELECT id, assigned_to, asset_id, brand, model FROM assets WHERE id = ?', [dbAssetId]);
                } else {
                  existingAsset = getOne('SELECT id, assigned_to, asset_id, brand, model FROM assets WHERE serial_number = ?', [normSer]);
                }

                if (existingAsset) {
                  if (existingAsset.assigned_to === empId) {
                    // Same owner: Merge details
                    runQuery(
                      `UPDATE assets SET 
                        brand = COALESCE(?, brand),
                        model = COALESCE(?, model),
                        operating_system = COALESCE(?, operating_system),
                        processor = COALESCE(?, processor),
                        room_number = COALESCE(?, room_number),
                        updated_at = datetime('now')
                       WHERE id = ?`,
                      [dev.brand, dev.model, dev.os || null, dev.processor || null, roomno, existingAsset.id]
                    );
                    updatedCount++;
                    processedSerialsInJob.set(normSer, existingAsset.id);
                  } else {
                    // Different owner: Serial duplicate conflict!
                    if (onDuplicate === 'flag') {
                      flaggedCount++;
                      runQuery(
                        `INSERT INTO import_conflicts (
                          job_id, sheet_name, row_number, serial_number, asset_category_id,
                          brand, model, asset_name, employee_name, employee_email, employee_phone,
                          employee_designation, employee_room, raw_row_data, existing_asset_id, resolved
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
                        [
                          jobId, sheetName, rowNum, normSer, dev.category_id, dev.brand, dev.model,
                          dev.name, name, email ? String(email) : null, phone ? String(phone) : null,
                          degn, roomno, JSON.stringify(rowObj), existingAsset.asset_id
                        ]
                      );
                      runQuery(
                        `INSERT INTO import_logs (job_id, sheet_name, row_number, level, message, raw_row_data)
                         VALUES (?, ?, ?, 'warn', ?, ?)`,
                        [jobId, sheetName, rowNum, `Flagged conflict: Serial '${normSer}' is already registered to another employee.`, JSON.stringify(rowObj)]
                      );
                    } else if (onDuplicate === 'reassign') {
                      runQuery(
                        `UPDATE assets SET assigned_to = ?, room_number = ?, status = 'assigned', updated_at = datetime('now') WHERE id = ?`,
                        [empId, roomno, existingAsset.id]
                      );
                      runQuery(
                        `INSERT INTO asset_history (asset_id, event_type, description, performed_by, from_employee, to_employee, created_at)
                         VALUES (?, 'assigned', 'Asset reassigned via duplicate serial overwrite during import', 1, ?, ?, datetime('now'))`,
                        [existingAsset.id, existingAsset.assigned_to, empId]
                      );
                      updatedCount++;
                      processedSerialsInJob.set(normSer, existingAsset.id);
                    } else if (onDuplicate === 'merge') {
                      runQuery(
                        `UPDATE assets SET 
                          brand = COALESCE(?, brand),
                          model = COALESCE(?, model),
                          assigned_to = ?,
                          room_number = COALESCE(?, room_number),
                          status = 'assigned',
                          updated_at = datetime('now')
                         WHERE id = ?`,
                        [dev.brand, dev.model, empId, roomno, existingAsset.id]
                      );
                      runQuery(
                        `INSERT INTO asset_history (asset_id, event_type, description, performed_by, from_employee, to_employee, created_at)
                         VALUES (?, 'updated', 'Asset details merged and reassigned during import', 1, ?, ?, datetime('now'))`,
                        [existingAsset.id, existingAsset.assigned_to, empId]
                      );
                      updatedCount++;
                      processedSerialsInJob.set(normSer, existingAsset.id);
                    } else if (onDuplicate === 'ignore') {
                      const assetId = generateUniqueAssetId(dev.category_id);
                      runQuery(
                        `INSERT INTO assets (
                          asset_id, asset_name, category_id, subcategory, brand, model, serial_number, 
                          operating_system, processor, status, assigned_to, department_id, room_number, created_at, updated_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'assigned', ?, ?, ?, datetime('now'), datetime('now'))`,
                        [
                          assetId, dev.name, dev.category_id, dev.subcategory, dev.brand, dev.model, normSer,
                          dev.os || null, dev.processor || null, empId, deptId, roomno
                        ]
                      );
                      const newAsset = getOne('SELECT id FROM assets WHERE asset_id = ?', [assetId]);
                      if (newAsset) {
                        runQuery(
                          `INSERT INTO asset_history (asset_id, event_type, description, performed_by, created_at)
                           VALUES (?, 'purchased', 'Duplicate asset created during import override', 1, datetime('now'))`,
                          [newAsset.id]
                        );
                        processedSerialsInJob.set(normSer, newAsset.id);
                      }
                      insertedCount++;
                    }
                  }
                } else {
                  const assetId = generateUniqueAssetId(dev.category_id);
                  runQuery(
                    `INSERT INTO assets (
                      asset_id, asset_name, category_id, subcategory, brand, model, serial_number, 
                      operating_system, processor, status, assigned_to, department_id, room_number, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'assigned', ?, ?, ?, datetime('now'), datetime('now'))`,
                    [
                      assetId, dev.name, dev.category_id, dev.subcategory, dev.brand, dev.model, normSer,
                      dev.os || null, dev.processor || null, empId, deptId, roomno
                    ]
                  );
                  const newAsset = getOne('SELECT id FROM assets WHERE asset_id = ?', [assetId]);
                  if (newAsset) {
                    runQuery(
                      `INSERT INTO asset_history (asset_id, event_type, description, performed_by, created_at)
                       VALUES (?, 'purchased', 'Asset created via import', 1, datetime('now'))`,
                      [newAsset.id]
                    );
                    processedSerialsInJob.set(normSer, newAsset.id);
                  }
                  insertedCount++;
                }
              } else {
                const randomSN = `SN-${dev.category_id === 1 ? 'DK' : dev.category_id === 3 ? 'PR' : dev.category_id === 5 ? 'SC' : 'UP'}-${Math.floor(100000 + Math.random() * 900000)}`;
                const assetId = generateUniqueAssetId(dev.category_id);
                runQuery(
                  `INSERT INTO assets (
                    asset_id, asset_name, category_id, subcategory, brand, model, serial_number, 
                    operating_system, processor, status, assigned_to, department_id, room_number, created_at, updated_at
                  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'assigned', ?, ?, ?, datetime('now'), datetime('now'))`,
                  [
                    assetId, dev.name, dev.category_id, dev.subcategory, dev.brand, dev.model, randomSN,
                    dev.os || null, dev.processor || null, empId, deptId, roomno
                  ]
                );
                const newAsset = getOne('SELECT id FROM assets WHERE asset_id = ?', [assetId]);
                if (newAsset) {
                  runQuery(
                    `INSERT INTO asset_history (asset_id, event_type, description, performed_by, created_at)
                     VALUES (?, 'purchased', 'Asset created via import (No Serial)', 1, datetime('now'))`,
                    [newAsset.id]
                  );
                }
                insertedCount++;
              }
            }

          } catch (rowErr) {
            console.error(`Row processing error in sheet ${sheetName} row ${rowNum}:`, rowErr);
            runQuery(
              `INSERT INTO import_logs (job_id, sheet_name, row_number, level, message, raw_row_data)
               VALUES (?, ?, ?, 'error', ?, ?)`,
              [jobId, sheetName, rowNum, `Unexpected row processing error: ${rowErr.message}`, JSON.stringify(rowObj)]
            );
          }
        });

        runQuery('COMMIT');

        // Update import progress counts
        runQuery(
          `UPDATE import_jobs SET 
            processed_rows = ?, 
            inserted_count = ?, 
            updated_count = ?, 
            flagged_count = ?, 
            skipped_count = ?
           WHERE id = ?`,
          [processedRows, insertedCount, updatedCount, flaggedCount, skippedCount, jobId]
        );
        saveDb();
      }

      runQuery(
        `UPDATE import_jobs SET 
          status = 'completed', 
          processed_rows = ?, 
          inserted_count = ?, 
          updated_count = ?, 
          flagged_count = ?, 
          skipped_count = ?, 
          updated_at = datetime('now')
         WHERE id = ?`,
        [processedRows, insertedCount, updatedCount, flaggedCount, skippedCount, jobId]
      );
      saveDb();

      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
      }

    } catch (fatalError) {
      console.error('Fatal import job error:', fatalError);
      try {
        runQuery('ROLLBACK');
      } catch (e) {}
      runQuery(
        `UPDATE import_jobs SET status = 'failed', error_message = ?, updated_at = datetime('now') WHERE id = ?`,
        [fatalError.message, jobId]
      );
      saveDb();
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
      }
    }
  });
}
