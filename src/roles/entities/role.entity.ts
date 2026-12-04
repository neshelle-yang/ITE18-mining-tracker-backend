import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('role')
export class Role {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS', name: 'role_id' })
  roleId: number;

  @Column({ name: 'role_type', type: 'varchar', length: 50, unique: true })
  roleType: string;
}
