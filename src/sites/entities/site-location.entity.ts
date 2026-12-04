import { Check, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Employee } from '../../employees/entities/employee.entity';

@Entity('site_location')
@Check('chk_site_type', `"type" IN ('Mining Pit','Surface Depot','Workshop','Warehouse')`)
export class SiteLocation {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS', name: 'location_id' })
  locationId: number;

  @Column({ name: 'location_name', type: 'varchar', length: 100, unique: true })
  locationName: string;

  @Column({ type: 'varchar', length: 30 })
  type: string;

  @Column({ name: 'supervisor_id', type: 'int', nullable: true })
  supervisorId: number | null;

  @ManyToOne(() => Employee, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'supervisor_id' })
  supervisor: Employee | null;
}
