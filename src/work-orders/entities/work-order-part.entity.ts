import { Check, Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { MaintenanceWorkOrder } from './maintenance-work-order.entity';
import { InventoryItem } from '../../inventory-items/entities/inventory-item.entity';

// Junction table with composite PK (work_order_id, item_id)
@Entity('work_order_parts')
@Check('chk_qty_used', '"quantity_used" > 0')
export class WorkOrderPart {
  @PrimaryColumn({ name: 'work_order_id', type: 'int' })
  workOrderId: number;

  @PrimaryColumn({ name: 'item_id', type: 'int' })
  itemId: number;

  @ManyToOne(() => MaintenanceWorkOrder, (wo) => wo.parts, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'work_order_id' })
  workOrder: MaintenanceWorkOrder;

  @ManyToOne(() => InventoryItem, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'item_id' })
  item: InventoryItem;

  @Column({ name: 'quantity_used', type: 'int' })
  quantityUsed: number;
}
