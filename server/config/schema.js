export function initializeSchema(db) {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    password_plain TEXT,
    role TEXT NOT NULL DEFAULT 'employee',
    full_name TEXT,
    is_locked INTEGER DEFAULT 0,
    failed_attempts INTEGER DEFAULT 0,
    last_login TEXT,
    refresh_token TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS departments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    code TEXT UNIQUE,
    priority_level INTEGER DEFAULT 3,
    head_name TEXT,
    floor TEXT,
    building TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    icon TEXT,
    parent_category TEXT,
    expected_life_years INTEGER DEFAULT 5,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    designation TEXT,
    department_id INTEGER,
    office_location TEXT,
    room_number TEXT,
    floor TEXT,
    building TEXT,
    joining_date TEXT,
    email TEXT,
    phone TEXT,
    manager_id INTEGER,
    user_id INTEGER,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id TEXT UNIQUE NOT NULL,
    asset_name TEXT NOT NULL,
    category_id INTEGER,
    subcategory TEXT,
    brand TEXT,
    model TEXT,
    serial_number TEXT,
    mac_address TEXT,
    ip_address TEXT,
    operating_system TEXT,
    ram TEXT,
    storage TEXT,
    processor TEXT,
    purchase_date TEXT,
    purchase_cost REAL DEFAULT 0,
    invoice_number TEXT,
    vendor TEXT,
    warranty_expiry TEXT,
    expected_life_years INTEGER DEFAULT 5,
    health_score INTEGER DEFAULT 100,
    status TEXT DEFAULT 'available',
    assigned_to INTEGER,
    department_id INTEGER,
    room_number TEXT,
    floor TEXT,
    building TEXT,
    installation_date TEXT,
    last_maintenance TEXT,
    next_maintenance TEXT,
    photo_url TEXT,
    remarks TEXT,
    printer TEXT,
    scanner TEXT,
    ups TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS asset_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id INTEGER,
    event_type TEXT NOT NULL,
    description TEXT,
    performed_by INTEGER,
    from_employee INTEGER,
    to_employee INTEGER,
    metadata TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS maintenance_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id INTEGER,
    maintenance_type TEXT,
    description TEXT,
    cost REAL DEFAULT 0,
    performed_by TEXT,
    scheduled_date TEXT,
    completed_date TEXT,
    next_due TEXT,
    status TEXT DEFAULT 'scheduled',
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER,
    request_type TEXT,
    category_requested TEXT,
    justification TEXT,
    priority TEXT DEFAULT 'medium',
    status TEXT DEFAULT 'pending',
    manager_approval_by INTEGER,
    manager_approval_date TEXT,
    manager_remarks TEXT,
    it_approval_by INTEGER,
    it_approval_date TEXT,
    it_remarks TEXT,
    fulfilled_asset_id INTEGER,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    user_email TEXT,
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id TEXT,
    details TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT,
    is_read INTEGER DEFAULT 0,
    link TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS vendors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact_person TEXT,
    email TEXT,
    phone TEXT,
    address TEXT,
    gst_number TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS approvals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_type TEXT NOT NULL,
    requested_by INTEGER NOT NULL,
    requested_by_name TEXT,
    role TEXT,
    payload TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    admin_note TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    reviewed_at TEXT,
    reviewed_by INTEGER
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS import_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL,
    filepath TEXT NOT NULL,
    status TEXT NOT NULL,
    total_rows INTEGER DEFAULT 0,
    processed_rows INTEGER DEFAULT 0,
    inserted_count INTEGER DEFAULT 0,
    updated_count INTEGER DEFAULT 0,
    flagged_count INTEGER DEFAULT 0,
    skipped_count INTEGER DEFAULT 0,
    on_duplicate_serial TEXT DEFAULT 'flag',
    sheet_configs TEXT,
    error_message TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS import_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id INTEGER NOT NULL,
    sheet_name TEXT,
    row_number INTEGER,
    level TEXT,
    message TEXT,
    raw_row_data TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS import_conflicts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id INTEGER NOT NULL,
    sheet_name TEXT,
    row_number INTEGER,
    serial_number TEXT NOT NULL,
    asset_category_id INTEGER,
    brand TEXT,
    model TEXT,
    asset_name TEXT,
    employee_name TEXT,
    employee_email TEXT,
    employee_phone TEXT,
    employee_designation TEXT,
    employee_room TEXT,
    raw_row_data TEXT,
    existing_asset_id TEXT,
    resolved INTEGER DEFAULT 0,
    resolution_action TEXT,
    resolved_at TEXT,
    resolved_by INTEGER
  )`);
}
