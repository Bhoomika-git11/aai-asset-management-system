import { initDatabase, runQuery, saveDb } from '../config/database.js';
import { initializeSchema } from '../config/schema.js';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function runSeeding() {
  const hash = bcrypt.hashSync('Admin@123', 10);

// ── USERS ────────────────────────────────────────────────────────────────────
const users = [
  ['admin@aai.gov.in', hash, 'Admin@123', 'admin', 'Rajesh Kumar'],
  ['it.admin@aai.gov.in', hash, 'Admin@123', 'admin', 'Priya Sharma'],
  ['inventory@aai.gov.in', hash, 'Admin@123', 'manager', 'Amit Patel'],
  ['manager.ops@aai.gov.in', hash, 'Admin@123', 'manager', 'Sunita Verma'],
  ['ravi.kumar@aai.gov.in', hash, 'Admin@123', 'employee', 'Ravi Kumar'],
  ['auditor@aai.gov.in', hash, 'Admin@123', 'employee', 'Deepak Joshi'],
  ['viewer@aai.gov.in', hash, 'Admin@123', 'employee', 'Meena Gupta'],
];
for (const u of users) {
  runQuery('INSERT INTO users (email, password_hash, password_plain, role, full_name) VALUES (?, ?, ?, ?, ?)', u);
}
console.log('✅ Users seeded');

// ── DEPARTMENTS ──────────────────────────────────────────────────────────────
const departments = [
  ['Regional Headquarters Northern Region', 'RHQ NR', 2, 'A. K. Sharma', 'Floor 3', 'Admin Block'],
  ['Law Department', 'LAW', 3, 'P. C. Sen', 'Floor 1', 'Terminal 1'],
  ['Union Office', 'UNION OFFICE', 3, 'R. S. Kapoor', 'Floor 1', 'Technical Block'],
  ['Technical / SC Section', 'TECH/SC', 1, 'M. K. Gupta', 'Floor 2', 'Technical Block'],
  ['SC Section', 'SC SECTION', 3, 'J. N. Prasad', 'Floor 2', 'Admin Block'],
  ['Vigilance Department', 'VIG', 2, 'S. K. Roy', 'Floor 3', 'Admin Block'],
  ['CNS Department', 'CNS', 1, 'R. K. Verma', 'Floor 4', 'ATC Tower'],
  ['Audit Room', 'AUDIT ROOM', 3, 'H. S. Mehta', 'Floor 2', 'Admin Block'],
  ['Finance Department', 'FIN', 3, 'Sunil Mehta', 'Floor 2', 'Terminal 1'],
  ['Civil Engineering', 'CIVIL', 2, 'V. K. Singh', 'Floor 1', 'Technical Block'],
  ['Fire Control Room', 'FIRE CONTROL ROOM', 1, 'S. S. Gill', 'Floor 1', 'Fire Station'],
  ['Store Department', 'STORE', 3, 'A. K. Patel', 'Floor 1', 'Cargo Complex'],
  ['MT Department', 'MT', 3, 'B. L. Yadav', 'Floor 1', 'Technical Block']
];
for (const d of departments) {
  runQuery('INSERT INTO departments (name, code, priority_level, head_name, floor, building) VALUES (?, ?, ?, ?, ?, ?)', d);
}
console.log('✅ Departments seeded');

const categories = [
  ['Desktop', '🖥️', null, 5],
  ['Desktop All in One', '🖥️', null, 5],
  ['Mono Printer', '🖨️', null, 5],
  ['MF Machine', '🖨️', null, 5],
  ['Scanner', '📠', null, 5],
  ['UPS', '🔋', null, 3],
  ['Biometric Machine', '🔒', null, 5],
];
for (const c of categories) {
  runQuery('INSERT INTO categories (name, icon, parent_category, expected_life_years) VALUES (?, ?, ?, ?)', c);
}
console.log('✅ Categories seeded');

// ── VENDORS ──────────────────────────────────────────────────────────────────
const vendors = [
  ['Dell India Pvt Ltd', 'Rahul Mehra', 'sales@dell.co.in', '011-4200-0000', 'Gurugram, Haryana', '06AABCD1234F1Z5'],
  ['HP India Sales Pvt Ltd', 'Sanjay Kapoor', 'enterprise@hp.co.in', '080-4151-0000', 'Bengaluru, Karnataka', '29AABCH1234P1ZA'],
  ['Lenovo India Pvt Ltd', 'Neeraj Gupta', 'support@lenovo.co.in', '080-3355-0000', 'Bengaluru, Karnataka', '29AABCL5678M1ZB'],
  ['Cisco Systems India', 'Amit Verma', 'sales@cisco.co.in', '080-4192-0000', 'Bengaluru, Karnataka', '29AABCC9012N1ZC'],
  ['Samsung India Electronics', 'Priya Das', 'b2b@samsung.co.in', '0124-488-0000', 'Gurugram, Haryana', '06AABCS3456P1ZD'],
  ['LG Electronics India', 'Vikash Singh', 'commercial@lg.co.in', '0120-256-0000', 'Noida, UP', '09AABCL7890Q1ZE'],
  ['Canon India Pvt Ltd', 'Suman Jha', 'enterprise@canon.co.in', '0120-682-0000', 'Noida, UP', '09AABCC1234R1ZF'],
  ['APC by Schneider Electric', 'Deepak Nair', 'ups@apc.co.in', '080-4028-0000', 'Bengaluru, Karnataka', '29AABCA5678S1ZG'],
  ['TP-Link India', 'Kiran Rao', 'sales@tp-link.co.in', '022-6253-0000', 'Mumbai, Maharashtra', '27AABCT9012T1ZH'],
  ['Hikvision India', 'Rajat Sharma', 'project@hikvision.co.in', '022-6180-0000', 'Mumbai, Maharashtra', '27AABCH3456U1ZI'],
];
for (const v of vendors) {
  runQuery('INSERT INTO vendors (name, contact_person, email, phone, address, gst_number) VALUES (?, ?, ?, ?, ?, ?)', v);
}
console.log('✅ Vendors seeded');

// ── EMPLOYEES ────────────────────────────────────────────────────────────────
const firstNames = ['Rajesh','Priya','Amit','Sunita','Ravi','Deepak','Meena','Vijay','Anita','Suresh','Kavita','Rakesh','Neha','Arun','Pooja','Manoj','Shalini','Rohit','Divya','Sandeep','Geeta','Nitin','Anjali','Vikram','Rekha','Ashish','Suman','Dinesh','Sapna','Gaurav'];
const lastNames = ['Kumar','Sharma','Patel','Verma','Singh','Joshi','Gupta','Yadav','Mishra','Chauhan','Reddy','Nair','Mehta','Iyer','Das'];
const designations = ['Director','Joint GM','Deputy GM','Senior Manager','Manager','Deputy Manager','Assistant Manager','Senior Officer','Officer','Junior Officer','Technician','Support Staff'];
const buildings = ['Terminal 1', 'Technical Block', 'Admin Block', 'ATC Tower', 'Cargo Complex', 'Fire Station'];
const rooms = [];
for (let f = 1; f <= 5; f++) for (let r = 1; r <= 10; r++) rooms.push(`${f}${String(r).padStart(2, '0')}`);

function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randDate(start, end) {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  return new Date(s + Math.random() * (e - s)).toISOString().split('T')[0];
}

const empCount = 30; // Reduced for performance, but sufficient
const usedNames = new Set();
for (let i = 0; i < empCount; i++) {
  let name;
  do { name = rand(firstNames) + ' ' + rand(lastNames); } while (usedNames.has(name));
  usedNames.add(name);

  const deptId = randInt(1, 13);
  const desigIdx = i < 4 ? randInt(0, 2) : i < 10 ? randInt(3, 5) : randInt(6, 11);
  const designation = designations[desigIdx];
  const empId = `AAI/EMP/${String(i + 1).padStart(4, '0')}`;
  const building = rand(buildings);
  const floor = `Floor ${randInt(1, 5)}`;
  const room = rand(rooms);
  const joiningDate = randDate('2015-01-01', '2025-12-31');
  const email = name.toLowerCase().replace(' ', '.') + '@aai.gov.in';
  const phone = `+91 ${randInt(70, 99)}${randInt(10000000, 99999999)}`;
  const managerId = i < 4 ? null : randInt(1, Math.min(i, 4));

  runQuery(
    `INSERT INTO employees (employee_id, name, designation, department_id, office_location, room_number, floor, building, joining_date, email, phone, manager_id, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [empId, name, designation, deptId, `${building}, ${floor}`, room, floor, building, joiningDate, email, phone, managerId, i === 4 ? 5 : null] // Map Ravi Kumar (index 4) to user_id 5 (ravi.kumar@aai.gov.in)
  );
}
console.log('✅ Employees seeded');

// ── ASSETS ───────────────────────────────────────────────────────────────────
const assetDefs = [
  { sub: 'Desktop PC', catId: 1, brands: ['Dell','HP','Lenovo'], models: {Dell:['OptiPlex 3090','OptiPlex 5090','OptiPlex 7090'],HP:['ProDesk 400 G7','EliteDesk 800 G6'],Lenovo:['ThinkCentre M70q']}, costMin: 35000, costMax: 80000, code: 'DSK', count: 20 },
  { sub: 'Desktop All in One', catId: 2, brands: ['HP','Dell'], models: {Dell:['OptiPlex 7490 AIO'],HP:['ProOne 440 G9 AIO']}, costMin: 40000, costMax: 90000, code: 'DAIO', count: 15 },
  { sub: 'Mono Printer', catId: 3, brands: ['HP','Canon'], models: {HP:['LaserJet Pro M404dn'],Canon:['imageCLASS LBP226dw']}, costMin: 15000, costMax: 40000, code: 'MPR', count: 15 },
  { sub: 'MF Machine', catId: 4, brands: ['HP','Canon'], models: {HP:['LaserJet Enterprise M609dn'],Canon:['imageRUNNER 2625i']}, costMin: 30000, costMax: 150000, code: 'MFM', count: 10 },
  { sub: 'Scanner', catId: 5, brands: ['Canon','Epson'], models: {Canon:['DR-C225II'],Epson:['DS-530 II']}, costMin: 10000, costMax: 35000, code: 'SCN', count: 10 },
  { sub: 'UPS', catId: 6, brands: ['APC','Eaton'], models: {APC:['Smart-UPS 1500'],Eaton:['5P 1550i']}, costMin: 5000, costMax: 45000, code: 'UPS', count: 15 },
  { sub: 'Biometric Machine', catId: 7, brands: ['ZKTeco','eSSL'], models: {ZKTeco:['SpeedFace V5L'],eSSL:['X990']}, costMin: 8000, costMax: 25000, code: 'BIO', count: 5 }
];

const statuses = ['In Use', 'In Use', 'In Use', 'In Store', 'In Store', 'Faulty', 'Retired'];
const rams = ['4GB','8GB','16GB','32GB'];
const storages = ['256GB SSD','512GB SSD','1TB HDD'];
const processors = ['Intel Core i5-12th Gen','Intel Core i7-12th Gen','AMD Ryzen 5 5600'];
const oses = ['Windows 10 Pro','Windows 11 Pro','Ubuntu 22.04 LTS'];

let assetSeq = 0;
const allAssets = [];

for (const def of assetDefs) {
  for (let i = 0; i < def.count; i++) {
    assetSeq++;
    const brand = rand(def.brands);
    const modelList = def.models[brand] || def.models[Object.keys(def.models)[0]];
    const model = rand(modelList);
    const purchaseYear = randInt(2020, 2025);
    const purchaseMonth = String(randInt(1, 12)).padStart(2, '0');
    const purchaseDay = String(randInt(1, 28)).padStart(2, '0');
    const purchaseDate = `${purchaseYear}-${purchaseMonth}-${purchaseDay}`;
    const warrantyExpiry = `${purchaseYear + 3}-${purchaseMonth}-${purchaseDay}`;
    const cost = randInt(def.costMin, def.costMax);
    const status = rand(statuses);
    const deptId = randInt(1, 13);
    const assignedTo = status === 'In Use' ? randInt(1, 30) : null;
    const assetId = `AAI/${def.code}/${purchaseYear}/${String(i + 1).padStart(4, '0')}`;
    const serial = `${brand.substring(0, 2).toUpperCase()}-${String(randInt(10000000, 99999999))}`;

    const yearsOld = 2026 - purchaseYear;
    const healthBase = Math.max(15, 100 - (yearsOld * 12) + randInt(-10, 10));
    const health = Math.min(100, Math.max(10, healthBase));

    const isComputing = [1, 2].includes(def.catId);
    const ram = isComputing ? rand(rams) : null;
    const storage = isComputing ? rand(storages) : null;
    const processor = isComputing ? rand(processors) : null;
    const os = isComputing ? rand(oses) : null;
    const mac = isComputing ? `${randInt(10,99)}:${randInt(10,99)}:${randInt(10,99)}:${randInt(10,99)}:${randInt(10,99)}:${randInt(10,99)}` : null;
    const ip = isComputing || [6, 7].includes(def.catId) ? `192.168.${randInt(1,20)}.${randInt(2,254)}` : null;

    const printer = isComputing ? (Math.random() > 0.5 ? 'HP LaserJet Pro M404dn' : null) : null;
    const scanner = isComputing ? (Math.random() > 0.7 ? 'Canon DR-C225II' : null) : null;
    const ups = isComputing ? (Math.random() > 0.3 ? 'APC Back-UPS 1100' : null) : null;

    const building = rand(buildings);
    const floor = `Floor ${randInt(1, 5)}`;
    const room = rand(rooms);
    const vendorName = rand(vendors)[0];
    const invoice = `INV/${purchaseYear}/${String(randInt(1000, 9999))}`;
    const expectedLife = 5;

    const installDate = purchaseDate;
    const lastMaint = yearsOld > 1 ? randDate(`${purchaseYear + 1}-01-01`, '2025-06-30') : null;
    const nextMaint = lastMaint ? (() => { const d = new Date(lastMaint); d.setMonth(d.getMonth() + 6); return d.toISOString().split('T')[0]; })() : null;

    runQuery(
      `INSERT INTO assets (asset_id, asset_name, category_id, subcategory, brand, model, serial_number, mac_address, ip_address, operating_system, ram, storage, processor, purchase_date, purchase_cost, invoice_number, vendor, warranty_expiry, expected_life_years, health_score, status, assigned_to, department_id, room_number, floor, building, installation_date, last_maintenance, next_maintenance, printer, scanner, ups)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [assetId, `${brand} ${model}`, def.catId, def.sub, brand, model, serial, mac, ip, os, ram, storage, processor, purchaseDate, cost, invoice, vendorName, warrantyExpiry, expectedLife, health, status, assignedTo, deptId, room, floor, building, installDate, lastMaint, nextMaint, printer, scanner, ups]
    );

    allAssets.push({ id: assetSeq, assetId, status, purchaseDate, assignedTo, deptId, sub: def.sub });
  }
}
console.log(`✅ ${assetSeq} Assets seeded`);

// ── ASSET HISTORY ────────────────────────────────────────────────────────────
const eventTypes = ['assigned', 'maintained', 'repaired', 'transferred', 'returned'];
for (const asset of allAssets) {
  runQuery(
    'INSERT INTO asset_history (asset_id, event_type, description, performed_by, created_at) VALUES (?, ?, ?, ?, ?)',
    [asset.id, 'purchased', `Asset ${asset.assetId} purchased and added to inventory`, 1, asset.purchaseDate]
  );

  if (asset.status === 'In Use' && asset.assignedTo) {
    runQuery(
      'INSERT INTO asset_history (asset_id, event_type, description, performed_by, to_employee, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [asset.id, 'assigned', `Assigned to employee`, 2, asset.assignedTo, randDate(asset.purchaseDate, '2025-06-30')]
    );
  }
}
console.log('✅ Asset history seeded');

// ── MAINTENANCE RECORDS ──────────────────────────────────────────────────────
const maintTypes = ['preventive', 'corrective', 'emergency'];
for (let i = 0; i < 50; i++) {
  const asset = rand(allAssets);
  const mType = rand(maintTypes);
  const cost = randInt(500, 15000);
  const scheduled = randDate('2024-01-01', '2025-12-31');
  const completed = Math.random() > 0.3 ? scheduled : null;
  const status = completed ? 'completed' : 'scheduled';
  const nextDue = scheduled;

  runQuery(
    `INSERT INTO maintenance_records (asset_id, maintenance_type, description, cost, performed_by, scheduled_date, completed_date, next_due, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [asset.id, mType, `${mType} maintenance`, cost, `Technician ${randInt(1, 5)}`, scheduled, completed, nextDue, status]
  );
}
console.log('✅ Maintenance records seeded');

  saveDb();
  console.log('\n🎉 Database seeded successfully!');
}

// Check if run directly
const isDirectRun = process.argv[1] && (
  process.argv[1] === __filename || 
  process.argv[1].endsWith('seed.js')
);

if (isDirectRun) {
  const DB_PATH = process.env.DATABASE_PATH || path.resolve(__dirname, '../data/database.sqlite');
  if (fs.existsSync(DB_PATH)) {
    try {
      fs.unlinkSync(DB_PATH);
    } catch (err) {
      console.error('Could not delete existing DB file:', err.message);
    }
  }

  const db = await initDatabase();
  initializeSchema(db);
  console.log('✅ Schema created');
  runSeeding();
  process.exit(0);
}
