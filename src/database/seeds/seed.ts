import * as bcrypt from 'bcrypt';
import dataSource from '../data-source';

async function run() {
  await dataSource.initialize();
  const q = (sql: string, p: any[] = []) => dataSource.query(sql, p);

  const [{ count }] = await q('SELECT COUNT(*)::int AS count FROM role');
  if (count > 0) {
    console.log('Seed skipped: data already exists.');
    return dataSource.destroy();
  }

  // ---- lookups ----
  for (const r of ['Administrator', 'Site Supervisor', 'Heavy Equipment Mechanic', 'Warehouse Clerk', 'Machine Operator'])
    await q('INSERT INTO role (role_type) VALUES ($1)', [r]);
  for (const p of ['Low', 'Medium', 'High', 'Critical'])
    await q('INSERT INTO priority (priority_level) VALUES ($1)', [p]);
  for (const s of ['Active', 'Under Maintenance', 'Decommissioned'])
    await q('INSERT INTO equipment_status (status_name) VALUES ($1)', [s]);
  for (const [b, m] of [['Komatsu', 'HD465'], ['Caterpillar', '390F'], ['Hitachi', 'EX1200'], ['Sandvik', 'DI650i']])
    await q('INSERT INTO equipment_brand (brand_name, model) VALUES ($1,$2)', [b, m]);

  // ---- employees (default test password: Password123!  -> change before demo/deploy) ----
  const hash = await bcrypt.hash('Password123!', 10);
  const emps: [string, string, string, string, string | null, string | null][] = [
    ['Maria', 'Santos', 'Administrator', 'm.santos@minesite.example', '09170000001', hash],
    ['Pedro', 'Dela Cruz', 'Site Supervisor', 'p.delacruz@minesite.example', '09170000002', hash],
    ['Juan', 'Reyes', 'Heavy Equipment Mechanic', 'j.reyes@minesite.example', '09170000003', hash],
    ['Ana', 'Lim', 'Warehouse Clerk', 'a.lim@minesite.example', '09170000004', hash],
    ['Ramon', 'Garcia', 'Machine Operator', 'r.garcia@minesite.example', '09170000005', null], // no login
  ];
  for (const [f, l, role, email, phone, pw] of emps)
    await q(
      `INSERT INTO employee (first_name,last_name,role_id,email,contact_number,password_hash)
       VALUES ($1,$2,(SELECT role_id FROM role WHERE role_type=$3),$4,$5,$6)`,
      [f, l, role, email, phone, pw],
    );

  // ---- sites ----
  const sites: [string, string, string][] = [
    ['North Pit A', 'Mining Pit', 'p.delacruz@minesite.example'],
    ['Central Warehouse', 'Warehouse', 'a.lim@minesite.example'],
    ['Main Workshop', 'Workshop', 'p.delacruz@minesite.example'],
    ['East Surface Depot', 'Surface Depot', 'p.delacruz@minesite.example'],
  ];
  for (const [n, t, sup] of sites)
    await q(
      `INSERT INTO site_location (location_name,type,supervisor_id)
       VALUES ($1,$2,(SELECT employee_id FROM employee WHERE email=$3))`,
      [n, t, sup],
    );

  // ---- equipment ----
  const eq: [string, string, string, string, string, string][] = [
    ['Komatsu', 'HD465', 'KMT-HD465-0001', 'Haul Truck', 'Active', 'North Pit A'],
    ['Caterpillar', '390F', 'CAT-390F-0002', 'Excavator', 'Under Maintenance', 'Main Workshop'],
    ['Hitachi', 'EX1200', 'HIT-EX1200-0003', 'Excavator', 'Active', 'North Pit A'],
    ['Sandvik', 'DI650i', 'SDV-DI650-0004', 'Drill Rig', 'Active', 'East Surface Depot'],
  ];
  for (const [b, m, sn, cat, st, loc] of eq)
    await q(
      `INSERT INTO equipment (brand_id,serial_number,category,status_id,purchase_date,location_id)
       VALUES ((SELECT brand_id FROM equipment_brand WHERE brand_name=$1 AND model=$2),$3,$4,
               (SELECT status_id FROM equipment_status WHERE status_name=$5),'2024-03-15',
               (SELECT location_id FROM site_location WHERE location_name=$6))`,
      [b, m, sn, cat, st, loc],
    );

  // ---- suppliers ----
  for (const [n, ph, em, ad] of [
    ['Mindanao Heavy Parts Inc.', '0822000001', 'sales@mhp.example', 'Davao City'],
    ['HydroTech Supply Co.', '0822000002', 'orders@hydrotech.example', 'Cagayan de Oro City'],
    ['DrillPro Philippines', '0822000003', 'info@drillpro.example', 'Butuan City'],
  ])
    await q('INSERT INTO supplier (supplier_name,phone,email,address) VALUES ($1,$2,$3,$4)', [n, ph, em, ad]);

  // ---- inventory (HYD-SEAL-01 is below reorder level on purpose, to test /low-stock) ----
  const items: [string, string, string, number, number, number, string][] = [
    ['Hydraulic Oil Filter', 'FLT-HYD-001', 'Filters', 40, 10, 850.0, 'HydroTech Supply Co.'],
    ['Boom Cylinder Seal Kit', 'HYD-SEAL-01', 'Hydraulics', 3, 5, 4200.0, 'HydroTech Supply Co.'],
    ['Drill Bit 6in', 'DRL-BIT-006', 'Drill Bits', 25, 8, 12500.0, 'DrillPro Philippines'],
    ['Engine Air Filter', 'FLT-AIR-002', 'Filters', 30, 10, 1100.0, 'Mindanao Heavy Parts Inc.'],
    ['Track Pad Assembly', 'TRK-PAD-003', 'Undercarriage', 12, 4, 9800.0, 'Mindanao Heavy Parts Inc.'],
  ];
  for (const [n, sku, cat, qty, ro, cost, sup] of items)
    await q(
      `INSERT INTO inventory_item (item_name,stock_keeping_unit,category,quantity_in_stock,reorder_level,unit_cost,supplier_id,warehouse_id)
       VALUES ($1,$2,$3,$4,$5,$6,(SELECT supplier_id FROM supplier WHERE supplier_name=$7),
               (SELECT location_id FROM site_location WHERE location_name='Central Warehouse'))`,
      [n, sku, cat, qty, ro, cost, sup],
    );

  // ---- one sample work order (Open, assigned to the mechanic) ----
  await q(
    `INSERT INTO maintenance_work_order (equipment_id,assigned_employee_id,issue_description,priority_id)
     VALUES ((SELECT equipment_id FROM equipment WHERE serial_number='CAT-390F-0002'),
             (SELECT employee_id FROM employee WHERE email='j.reyes@minesite.example'),
             'Hydraulic oil leak on boom cylinder',
             (SELECT priority_id FROM priority WHERE priority_level='High'))`,
  );

  console.log('Seed complete.');
  await dataSource.destroy();
}

run().catch((e) => {
  console.error('Seed failed:', e.message);
  process.exit(1);
});
