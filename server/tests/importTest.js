import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Set test DB path BEFORE loading database modules
const testDbPath = path.resolve(__dirname, '../data/test_database.sqlite');
process.env.DATABASE_PATH = testDbPath;

if (fs.existsSync(testDbPath)) {
  fs.unlinkSync(testDbPath);
}

// Dynamically import database and controllers
const { initDatabase } = await import('../config/database.js');
const { initializeSchema } = await import('../config/schema.js');
const { startBackgroundImport, resolveConflict } = await import('../controllers/importController.js');
const { getOne, getAll, runQuery } = await import('../config/database.js');
import ExcelJS from 'exceljs';

async function createTestWorkbook(filePath) {
  const workbook = new ExcelJS.Workbook();

  // 1. Combined Master Sheet
  const masterSheet = workbook.addWorksheet('RHQ Combined');
  masterSheet.addRow([
    'S/No', 'Name', 'Designation', 'Room No', 'Email', 'Mobile', 
    'CPU Make', 'CPU Model', 'CPU Serial No', 
    'Printer Make', 'Printer Model', 'Printer Serial No'
  ]);
  
  // Row 1: Normal Employee & desktop asset
  masterSheet.addRow([
    1, 'John Doe', 'Manager', 'Room 101', 'john.doe@aai.gov.in', '9876543210',
    'Dell', 'OptiPlex 3090', 'SN-DELL-1111',
    '', '', ''
  ]);
  
  // Row 2: Same Employee (Natural Key lookup), second asset (should update/merge employee, add printer)
  masterSheet.addRow([
    2, 'John Doe', 'Manager', 'Room 101', 'john.doe@aai.gov.in', '9876543210',
    '', '', '',
    'HP', 'LaserJet M404', 'SN-HP-2222'
  ]);

  // Row 3: Blank Row (should be skipped)
  masterSheet.addRow(['', '', '', '', '', '', '', '', '', '', '', '']);

  // Row 4: Continuation row (blank name, but has room & CPU detail -> forward fill John Doe)
  masterSheet.addRow([
    '', '', '', '', '', '',
    'Lenovo', 'ThinkCentre', 'SN-LENOVO-3333',
    '', '', ''
  ]);

  // Row 5: New Employee, same serial 'SN-DELL-1111' (Conflict!)
  masterSheet.addRow([
    3, 'Alice Smith', 'Analyst', 'Room 202', 'alice.smith@aai.gov.in', '9998887776',
    'Dell', 'OptiPlex 3090', 'SN-DELL-1111',
    '', '', ''
  ]);

  // 2. Device Registry Sheet
  const deviceSheet = workbook.addWorksheet('Mono Printers');
  deviceSheet.addRow(['S/No', 'Name', 'Designation', 'Room No', 'Brand', 'Model', 'Serial No']);
  
  // Row 1: Alice Smith again (natural key), and printer
  deviceSheet.addRow([
    1, 'Alice Smith', 'Analyst', 'Room 202', 'Canon', 'LBP226', 'SN-CANON-4444'
  ]);

  // Row 2: Empty/N/A serial row (synthetic serial generation)
  deviceSheet.addRow([
    2, 'Bob Jones', 'Staff', 'Room 303', 'Epson', 'DS-530', 'N/A'
  ]);

  await workbook.xlsx.writeFile(filePath);
  console.log('✅ Generated sample test Excel workbook:', filePath);
}

async function runTests() {
  console.log('🧪 Starting Excel Import Pipeline Tests...');

  const db = await initDatabase();
  initializeSchema(db);

  // Seed default department
  runQuery('INSERT INTO departments (name, code) VALUES ("IT Department", "IT")');
  
  // Seed admin user for auditing
  runQuery(
    `INSERT INTO users (email, password_hash, role, full_name) 
     VALUES ('admin@aai.gov.in', 'hash', 'admin', 'System Admin')`
  );

  const testFile = path.resolve(__dirname, '../data/test_import.xlsx');
  await createTestWorkbook(testFile);

  // Configuration for import
  const sheetConfigs = [
    { name: 'RHQ Combined', import: true, type: 'combined', categoryId: 1 },
    { name: 'Mono Printers', import: true, type: 'device', categoryId: 3 }
  ];

  // Insert job
  const jobResult = runQuery(
    `INSERT INTO import_jobs (filename, filepath, status, total_rows, processed_rows, on_duplicate_serial, sheet_configs, created_at)
     VALUES (?, ?, 'pending', 0, 0, 'flag', ?, datetime('now'))`,
    ['test_import.xlsx', testFile, JSON.stringify(sheetConfigs)]
  );
  
  const jobId = jobResult.lastInsertRowid;

  // Run the background importer
  await startBackgroundImport(jobId);

  // Wait a brief moment for async process loop to complete
  await new Promise(resolve => setTimeout(resolve, 1500));

  // Retrieve finished job summary
  const job = getOne('SELECT * FROM import_jobs WHERE id = ?', [jobId]);
  console.log('📊 Job Summary in DB:', job);

  console.log('--- ALL ASSETS IN TEST DB ---');
  console.log(getAll('SELECT id, asset_id, asset_name, serial_number, assigned_to FROM assets'));
  console.log('--- ALL CONFLICTS IN TEST DB ---');
  console.log(getAll('SELECT * FROM import_conflicts'));
  console.log('--- ALL LOGS IN TEST DB ---');
  console.log(getAll('SELECT * FROM import_logs'));

  // Assertions
  if (!job || job.status !== 'completed') {
    throw new Error('❌ Test Failed: Job did not complete successfully. Status: ' + (job ? job.status : 'null'));
  }

  console.log('🔍 Running assertions on imported data...');

  // Check Employees Count
  // Should create John Doe, Alice Smith, Bob Jones. Total = 3 employees.
  const employees = getAll('SELECT * FROM employees');
  console.log(`👥 Employees Created: ${employees.length}`, employees.map(e => `${e.name} (${e.employee_id})`));
  if (employees.length !== 3) {
    throw new Error(`❌ Test Failed: Expected 3 employees, found ${employees.length}`);
  }

  // Check John Doe (Room 101) has both a Desktop and a Printer
  const john = getOne('SELECT id FROM employees WHERE name = "John Doe"');
  const johnAssets = getAll('SELECT * FROM assets WHERE assigned_to = ?', [john.id]);
  console.log(`💼 John Doe Assets count: ${johnAssets.length}`, johnAssets.map(a => `${a.asset_name} (S/N: ${a.serial_number})`));
  
  if (johnAssets.length !== 3) {
    throw new Error(`❌ Test Failed: Expected John Doe to have 3 assets, found ${johnAssets.length}`);
  }

  // Check unique serial number conflict for SN-DELL-1111 (Alice Smith)
  const conflicts = getAll('SELECT * FROM import_conflicts WHERE job_id = ?', [jobId]);
  console.log(`⚠️ Flagged conflicts: ${conflicts.length}`, conflicts.map(c => `Serial: ${c.serial_number}, New Owner: ${c.employee_name}, Existing Asset: ${c.existing_asset_id}`));
  if (conflicts.length !== 1) {
    throw new Error(`❌ Test Failed: Expected 1 serial conflict, found ${conflicts.length}`);
  }

  const conflict = conflicts[0];
  if (conflict.serial_number !== 'SN-DELL-1111' || conflict.employee_name !== 'Alice Smith') {
    throw new Error('❌ Test Failed: Incorrect conflict record saved');
  }

  // Resolve conflict: Reassign SN-DELL-1111 to Alice Smith
  console.log('🔄 Resolving conflict: Reassigning SN-DELL-1111 to Alice Smith...');
  
  const req = {
    params: { conflictId: conflict.id },
    body: { action: 'reassign' },
    user: { id: 1, role: 'admin' }
  };
  
  const res = {
    status: (code) => ({
      json: (data) => {
        console.log(`🎯 Conflict Resolution Result Code ${code}:`, data.message);
        return data;
      }
    })
  };

  await resolveConflict(req, res);

  // Assert reassignment
  const alice = getOne('SELECT id FROM employees WHERE name = "Alice Smith"');
  const aliceAssets = getAll('SELECT * FROM assets WHERE assigned_to = ?', [alice.id]);
  console.log(`💼 Alice Smith Assets:`, aliceAssets.map(a => `${a.asset_name} (S/N: ${a.serial_number})`));
  
  if (aliceAssets.length !== 2) {
    throw new Error(`❌ Test Failed: Expected Alice Smith to have 2 assets, found ${aliceAssets.length}`);
  }

  // Verify Bob Jones has a synthetic serial number generated (since original was N/A)
  const bob = getOne('SELECT id FROM employees WHERE name = "Bob Jones"');
  const bobAssets = getAll('SELECT * FROM assets WHERE assigned_to = ?', [bob.id]);
  console.log(`💼 Bob Jones Assets:`, bobAssets.map(a => `${a.asset_name} (S/N: ${a.serial_number})`));
  if (bobAssets.length !== 1 || bobAssets[0].serial_number.startsWith('SN-N/A')) {
    throw new Error(`❌ Test Failed: Bob Jones asset serial number is invalid: ${bobAssets[0]?.serial_number}`);
  }

  console.log('🎉 ALL TESTS PASSED SUCCESSFULLY! 🚀');

  // Clean up
  if (fs.existsSync(testFile)) {
    fs.unlinkSync(testFile);
  }
  if (fs.existsSync(testDbPath)) {
    fs.unlinkSync(testDbPath);
  }
}

runTests().catch(err => {
  console.error('❌ Test Execution Failed:', err);
  process.exit(1);
});
