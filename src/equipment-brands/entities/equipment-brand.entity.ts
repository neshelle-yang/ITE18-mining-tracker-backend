import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';

@Entity('equipment_brand')
@Unique('uq_equipment_brand_name_model', ['brandName', 'model'])
export class EquipmentBrand {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS', name: 'brand_id' })
  brandId: number;

  @Column({ name: 'brand_name', type: 'varchar', length: 80 })
  brandName: string;

  @Column({ type: 'varchar', length: 80 })
  model: string;
}
