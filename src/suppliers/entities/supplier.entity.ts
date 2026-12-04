import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('supplier')
export class Supplier {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS', name: 'supplier_id' })
  supplierId: number;

  @Column({ name: 'supplier_name', type: 'varchar', length: 120, unique: true })
  supplierName: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  address: string | null;
}
