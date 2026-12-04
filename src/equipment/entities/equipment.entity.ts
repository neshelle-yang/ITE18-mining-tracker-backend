import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { EquipmentBrand } from '../../equipment-brands/entities/equipment-brand.entity';
import { EquipmentStatus } from '../../equipment-statuses/entities/equipment-status.entity';
import { SiteLocation } from '../../sites/entities/site-location.entity';

@Entity('equipment')
export class Equipment {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS', name: 'equipment_id' })
  equipmentId: number;

  @Column({ name: 'brand_id', type: 'int' })
  brandId: number;

  @ManyToOne(() => EquipmentBrand, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'brand_id' })
  brand: EquipmentBrand;

  @Column({ name: 'serial_number', type: 'varchar', length: 60, unique: true })
  serialNumber: string;

  @Column({ type: 'varchar', length: 50 })
  category: string;

  @Column({ name: 'status_id', type: 'int' })
  statusId: number;

  @ManyToOne(() => EquipmentStatus, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'status_id' })
  status: EquipmentStatus;

  @Column({ name: 'purchase_date', type: 'date', nullable: true })
  purchaseDate: string | null;

  @Column({ name: 'location_id', type: 'int' })
  locationId: number;

  @ManyToOne(() => SiteLocation, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'location_id' })
  location: SiteLocation;
}
