import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1796342400000 implements MigrationInterface {
  name = 'InitialSchema1796342400000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE role (
      role_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      role_type VARCHAR(50) NOT NULL UNIQUE)`);

    await q.query(`CREATE TABLE priority (
      priority_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      priority_level VARCHAR(20) NOT NULL UNIQUE)`);

    await q.query(`CREATE TABLE equipment_status (
      status_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      status_name VARCHAR(30) NOT NULL UNIQUE)`);

    await q.query(`CREATE TABLE equipment_brand (
      brand_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      brand_name VARCHAR(80) NOT NULL,
      model VARCHAR(80) NOT NULL,
      CONSTRAINT uq_equipment_brand_name_model UNIQUE (brand_name, model))`);

    await q.query(`CREATE TABLE employee (
      employee_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      first_name VARCHAR(60) NOT NULL,
      last_name VARCHAR(60) NOT NULL,
      role_id INTEGER NOT NULL REFERENCES role(role_id) ON DELETE RESTRICT,
      contact_number VARCHAR(20),
      email VARCHAR(120) NOT NULL UNIQUE,
      password_hash VARCHAR(255),
      is_active BOOLEAN NOT NULL DEFAULT TRUE)`);

    await q.query(`CREATE TABLE site_location (
      location_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      location_name VARCHAR(100) NOT NULL UNIQUE,
      type VARCHAR(30) NOT NULL,
      supervisor_id INTEGER REFERENCES employee(employee_id) ON DELETE RESTRICT,
      CONSTRAINT chk_site_type CHECK (type IN ('Mining Pit','Surface Depot','Workshop','Warehouse')))`);

    await q.query(`CREATE TABLE equipment (
      equipment_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      brand_id INTEGER NOT NULL REFERENCES equipment_brand(brand_id) ON DELETE RESTRICT,
      serial_number VARCHAR(60) NOT NULL UNIQUE,
      category VARCHAR(50) NOT NULL,
      status_id INTEGER NOT NULL REFERENCES equipment_status(status_id) ON DELETE RESTRICT,
      purchase_date DATE,
      location_id INTEGER NOT NULL REFERENCES site_location(location_id) ON DELETE RESTRICT)`);

    await q.query(`CREATE TABLE supplier (
      supplier_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      supplier_name VARCHAR(120) NOT NULL UNIQUE,
      phone VARCHAR(20),
      email VARCHAR(120),
      address VARCHAR(255))`);

    await q.query(`CREATE TABLE inventory_item (
      item_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      item_name VARCHAR(120) NOT NULL,
      stock_keeping_unit VARCHAR(50) NOT NULL UNIQUE,
      category VARCHAR(50) NOT NULL,
      quantity_in_stock INTEGER NOT NULL DEFAULT 0,
      reorder_level INTEGER NOT NULL DEFAULT 0,
      unit_cost NUMERIC(12,2) NOT NULL,
      supplier_id INTEGER NOT NULL REFERENCES supplier(supplier_id) ON DELETE RESTRICT,
      warehouse_id INTEGER NOT NULL REFERENCES site_location(location_id) ON DELETE RESTRICT,
      CONSTRAINT chk_item_qty CHECK (quantity_in_stock >= 0),
      CONSTRAINT chk_item_reorder CHECK (reorder_level >= 0),
      CONSTRAINT chk_item_cost CHECK (unit_cost >= 0))`);

    await q.query(`CREATE TABLE maintenance_work_order (
      work_order_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      equipment_id INTEGER NOT NULL REFERENCES equipment(equipment_id) ON DELETE RESTRICT,
      assigned_employee_id INTEGER REFERENCES employee(employee_id) ON DELETE RESTRICT,
      issue_description TEXT NOT NULL,
      priority_id INTEGER NOT NULL REFERENCES priority(priority_id) ON DELETE RESTRICT,
      status VARCHAR(20) NOT NULL DEFAULT 'Open',
      created_at TIMESTAMP NOT NULL DEFAULT now(),
      resolved_at TIMESTAMP,
      CONSTRAINT chk_wo_status CHECK (status IN ('Open','In Progress','On Hold','Completed','Cancelled')),
      CONSTRAINT chk_wo_resolved CHECK (resolved_at IS NULL OR resolved_at >= created_at))`);

    await q.query(`CREATE TABLE work_order_parts (
      work_order_id INTEGER NOT NULL REFERENCES maintenance_work_order(work_order_id) ON DELETE RESTRICT,
      item_id INTEGER NOT NULL REFERENCES inventory_item(item_id) ON DELETE RESTRICT,
      quantity_used INTEGER NOT NULL,
      PRIMARY KEY (work_order_id, item_id),
      CONSTRAINT chk_qty_used CHECK (quantity_used > 0))`);

    // Helpful indexes for the filters planned in the API
    await q.query(`CREATE INDEX idx_equipment_location ON equipment(location_id)`);
    await q.query(`CREATE INDEX idx_equipment_status ON equipment(status_id)`);
    await q.query(`CREATE INDEX idx_wo_equipment ON maintenance_work_order(equipment_id)`);
    await q.query(`CREATE INDEX idx_wo_assignee ON maintenance_work_order(assigned_employee_id)`);
    await q.query(`CREATE INDEX idx_item_supplier ON inventory_item(supplier_id)`);
    await q.query(`CREATE INDEX idx_item_warehouse ON inventory_item(warehouse_id)`);
  }

  public async down(q: QueryRunner): Promise<void> {
    for (const t of [
      'work_order_parts', 'maintenance_work_order', 'inventory_item', 'supplier', 'equipment',
      'site_location', 'employee', 'equipment_brand', 'equipment_status', 'priority', 'role',
    ]) {
      await q.query(`DROP TABLE IF EXISTS ${t} CASCADE`);
    }
  }
}
