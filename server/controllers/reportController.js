import { runQuery, getAll, getOne, saveDb } from '../config/database.js';
import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';

export const getAssetsSummary = async (req, res) => {
  try {
    const totalAssets = getOne('SELECT COUNT(*) as count FROM assets')?.count || 0;

    // By status
    const byStatus = getAll(
      `SELECT status, COUNT(*) as count FROM assets GROUP BY status`
    );

    // By category
    const byCategory = getAll(
      `SELECT c.name as category, COUNT(a.id) as count
       FROM categories c
       LEFT JOIN assets a ON a.category_id = c.id
       GROUP BY c.id, c.name`
    );

    // By department
    const byDepartment = getAll(
      `SELECT d.name as department, COUNT(a.id) as count
       FROM departments d
       LEFT JOIN assets a ON a.department_id = d.id
       GROUP BY d.id, d.name`
    );

    const totalValue = getOne('SELECT SUM(purchase_cost) as total FROM assets')?.total || 0;

    const avgAge = getOne(
      `SELECT AVG((julianday('now') - julianday(purchase_date)) / 365.25) as avg_years
       FROM assets
       WHERE purchase_date IS NOT NULL`
    )?.avg_years || 0;

    // Warranty status
    const warrantyActive = getOne(
      "SELECT COUNT(*) as count FROM assets WHERE warranty_expiry > date('now')"
    )?.count || 0;
    const warrantyExpired = getOne(
      "SELECT COUNT(*) as count FROM assets WHERE warranty_expiry <= date('now')"
    )?.count || 0;
    const warrantyExpiring30d = getOne(
      "SELECT COUNT(*) as count FROM assets WHERE warranty_expiry BETWEEN date('now') AND date('now','+30 days')"
    )?.count || 0;

    res.json({
      success: true,
      data: {
        totalAssets,
        byStatus,
        byCategory,
        byDepartment,
        totalValue,
        averageAge: Math.round(avgAge * 100) / 100,
        warrantyStatus: {
          active: warrantyActive,
          expired: warrantyExpired,
          expiringSoon: warrantyExpiring30d,
        },
      },
      message: 'Assets summary retrieved successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const generatePDF = async (req, res) => {
  try {
    const assets = getAll(
      `SELECT a.asset_id, a.asset_name, c.name as category, a.status,
              e.name as assigned_to, a.purchase_date, a.purchase_cost
       FROM assets a
       LEFT JOIN categories c ON a.category_id = c.id
       LEFT JOIN employees e ON a.assigned_to = e.id
       ORDER BY a.asset_name ASC`
    );

    const totalAssets = assets.length;
    const totalValue = assets.reduce((sum, a) => sum + (a.purchase_cost || 0), 0);
    const assignedCount = assets.filter((a) => a.status === 'assigned').length;
    const availableCount = assets.filter((a) => a.status === 'available').length;

    const doc = new PDFDocument({ margin: 50, size: 'A4', layout: 'landscape' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="asset-report.pdf"');

    doc.pipe(res);

    // Title
    doc.fontSize(20).font('Helvetica-Bold').text('AAI IT Asset Management Report', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica').text(`Generated on: ${new Date().toLocaleDateString('en-IN')}`, { align: 'center' });
    doc.moveDown(1);

    // Summary Stats
    doc.fontSize(14).font('Helvetica-Bold').text('Summary');
    doc.moveDown(0.3);
    doc.fontSize(10).font('Helvetica');
    doc.text(`Total Assets: ${totalAssets}`);
    doc.text(`Total Value: ₹${totalValue.toLocaleString('en-IN')}`);
    doc.text(`Assigned: ${assignedCount}`);
    doc.text(`Available: ${availableCount}`);
    doc.moveDown(1);

    // Table Header
    doc.fontSize(12).font('Helvetica-Bold').text('Asset Details');
    doc.moveDown(0.5);

    const tableTop = doc.y;
    const colWidths = [80, 130, 90, 70, 110, 80, 80];
    const headers = ['Asset ID', 'Name', 'Category', 'Status', 'Assigned To', 'Purchase Date', 'Cost (₹)'];
    const tableLeft = 50;

    // Draw header row
    doc.fontSize(8).font('Helvetica-Bold');
    let xPos = tableLeft;
    headers.forEach((header, i) => {
      doc.text(header, xPos, tableTop, { width: colWidths[i], align: 'left' });
      xPos += colWidths[i];
    });

    doc.moveTo(tableLeft, tableTop + 12).lineTo(tableLeft + colWidths.reduce((a, b) => a + b, 0), tableTop + 12).stroke();

    // Draw rows
    doc.font('Helvetica').fontSize(7);
    let yPos = tableTop + 16;

    for (const asset of assets) {
      if (yPos > 550) {
        doc.addPage();
        yPos = 50;
      }

      xPos = tableLeft;
      const row = [
        asset.asset_id || '',
        (asset.asset_name || '').substring(0, 25),
        (asset.category || '').substring(0, 18),
        asset.status || '',
        (asset.assigned_to || 'Unassigned').substring(0, 20),
        asset.purchase_date || '',
        asset.purchase_cost ? asset.purchase_cost.toLocaleString('en-IN') : '0',
      ];

      row.forEach((cell, i) => {
        doc.text(cell, xPos, yPos, { width: colWidths[i], align: 'left' });
        xPos += colWidths[i];
      });

      yPos += 14;
    }

    doc.end();
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};

export const generateExcel = async (req, res) => {
  try {
    const assets = getAll(
      `SELECT a.*, c.name as category_name, d.name as department_name, e.name as assigned_to_name
       FROM assets a
       LEFT JOIN categories c ON a.category_id = c.id
       LEFT JOIN departments d ON a.department_id = d.id
       LEFT JOIN employees e ON a.assigned_to = e.id
       ORDER BY a.asset_name ASC`
    );

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'AAI IT Asset Management';
    workbook.created = new Date();

    // Sheet 1: Assets
    const assetsSheet = workbook.addWorksheet('Assets');

    assetsSheet.columns = [
      { header: 'Asset ID', key: 'asset_id', width: 15 },
      { header: 'Asset Name', key: 'asset_name', width: 30 },
      { header: 'Category', key: 'category_name', width: 20 },
      { header: 'Department', key: 'department_name', width: 20 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Assigned To', key: 'assigned_to_name', width: 25 },
      { header: 'Brand', key: 'brand', width: 15 },
      { header: 'Model', key: 'model', width: 20 },
      { header: 'Serial Number', key: 'serial_number', width: 20 },
      { header: 'Purchase Date', key: 'purchase_date', width: 15 },
      { header: 'Purchase Cost', key: 'purchase_cost', width: 15 },
      { header: 'Vendor', key: 'vendor', width: 20 },
      { header: 'Warranty Expiry', key: 'warranty_expiry', width: 15 },
      { header: 'Health Score', key: 'health_score', width: 12 },
      { header: 'Location', key: 'location', width: 20 },
    ];

    // Style header row
    const headerRow = assetsSheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1F4E79' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    assets.forEach((asset) => {
      assetsSheet.addRow({
        asset_id: asset.asset_id,
        asset_name: asset.asset_name,
        category_name: asset.category_name || '',
        department_name: asset.department_name || '',
        status: asset.status,
        assigned_to_name: asset.assigned_to_name || 'Unassigned',
        brand: asset.brand || '',
        model: asset.model || '',
        serial_number: asset.serial_number || '',
        purchase_date: asset.purchase_date || '',
        purchase_cost: asset.purchase_cost || 0,
        vendor: asset.vendor || '',
        warranty_expiry: asset.warranty_expiry || '',
        health_score: asset.health_score || 0,
        location: [asset.building, asset.floor, asset.room_number].filter(Boolean).join(', '),
      });
    });

    // Sheet 2: Summary
    const summarySheet = workbook.addWorksheet('Summary');

    summarySheet.columns = [
      { header: 'Metric', key: 'metric', width: 30 },
      { header: 'Value', key: 'value', width: 20 },
    ];

    const summaryHeaderRow = summarySheet.getRow(1);
    summaryHeaderRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    summaryHeaderRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1F4E79' },
    };
    summaryHeaderRow.alignment = { vertical: 'middle', horizontal: 'center' };

    const totalAssets = assets.length;
    const totalValue = assets.reduce((sum, a) => sum + (a.purchase_cost || 0), 0);
    const assignedCount = assets.filter((a) => a.status === 'assigned').length;
    const availableCount = assets.filter((a) => a.status === 'available').length;
    const underRepairCount = assets.filter((a) => a.status === 'under_repair').length;
    const disposedCount = assets.filter((a) => a.status === 'disposed').length;

    const summaryData = [
      { metric: 'Total Assets', value: totalAssets },
      { metric: 'Total Value (₹)', value: totalValue },
      { metric: 'Assigned Assets', value: assignedCount },
      { metric: 'Available Assets', value: availableCount },
      { metric: 'Under Repair', value: underRepairCount },
      { metric: 'Disposed', value: disposedCount },
      { metric: 'Report Generated', value: new Date().toLocaleDateString('en-IN') },
    ];

    summaryData.forEach((row) => summarySheet.addRow(row));

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="asset-report.xlsx"');

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(500).json({ success: false, data: null, message: error.message });
  }
};
