import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('equipment_status')
export class EquipmentStatus {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS', name: 'status_id' })
  statusId: number;

  @Column({ name: 'status_name', type: 'varchar', length: 30, unique: true })
  statusName: string;
}
