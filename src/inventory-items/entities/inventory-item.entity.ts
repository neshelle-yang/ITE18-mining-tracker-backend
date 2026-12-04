import { Check, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Supplier } from '../../suppliers/entities/supplier.entity';
import { SiteLocation } from '../../sites/entities/site-location.entity';

@Entity('inventory_item')
@Check('chk_item_qty', '"quantity_in_stock" >= 0')
@Check('chk_item_reorder', '"reorder_level" >= 0')
@Check('chk_item_cost', '"unit_cost" >= 0')
export class InventoryItem {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS', name: 'item_id' })
  itemId: number;

  @Column({ name: 'item_name', type: 'varchar', length: 120 })
  itemName: string;

  @Column({ name: 'stock_keeping_unit', type: 'varchar', length: 50, unique: true })
  stockKeepingUnit: string;

  @Column({ type: 'varchar', length: 50 })
  category: string;

  @Column({ name: 'quantity_in_stock', type: 'int', default: 0 })
  quantityInStock: number;

  @Column({ name: 'reorder_level', type: 'int', default: 0 })
  reorderLevel: number;

  // NUMERIC comes back from pg as string, so convert to number
  @Column({
    name: 'unit_cost',
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: { to: (v: number) => v, from: (v: string) => (v === null ? null : parseFloat(v)) },
  })
  unitCost: number;

  @Column({ name: 'supplier_id', type: 'int' })
  supplierId: number;

  @ManyToOne(() => Supplier, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'supplier_id' })
  supplier: Supplier;

  @Column({ name: 'warehouse_id', type: 'int' })
  warehouseId: number;

  @ManyToOne(() => SiteLocation, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'warehouse_id' })
  warehouse: SiteLocation;
}
