import {
  Check, Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn,
} from 'typeorm';
import { Equipment } from '../../equipment/entities/equipment.entity';
import { Employee } from '../../employees/entities/employee.entity';
import { Priority } from '../../priorities/entities/priority.entity';
import { WorkOrderPart } from './work-order-part.entity';

@Entity('maintenance_work_order')
@Check('chk_wo_status', `"status" IN ('Open','In Progress','On Hold','Completed','Cancelled')`)
@Check('chk_wo_resolved', '"resolved_at" IS NULL OR "resolved_at" >= "created_at"')
export class MaintenanceWorkOrder {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS', name: 'work_order_id' })
  workOrderId: number;

  @Column({ name: 'equipment_id', type: 'int' })
  equipmentId: number;

  @ManyToOne(() => Equipment, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'equipment_id' })
  equipment: Equipment;

  @Column({ name: 'assigned_employee_id', type: 'int', nullable: true })
  assignedEmployeeId: number | null;

  @ManyToOne(() => Employee, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'assigned_employee_id' })
  assignedEmployee: Employee | null;

  @Column({ name: 'issue_description', type: 'text' })
  issueDescription: string;

  @Column({ name: 'priority_id', type: 'int' })
  priorityId: number;

  @ManyToOne(() => Priority, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'priority_id' })
  priority: Priority;

  @Column({ type: 'varchar', length: 20, default: 'Open' })
  status: string;

  @Column({ name: 'created_at', type: 'timestamp', default: () => 'now()' })
  createdAt: Date;

  @Column({ name: 'resolved_at', type: 'timestamp', nullable: true })
  resolvedAt: Date | null;

  @OneToMany(() => WorkOrderPart, (p) => p.workOrder)
  parts: WorkOrderPart[];
}
