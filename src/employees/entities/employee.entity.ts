import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from '../../roles/entities/role.entity';

@Entity('employee')
export class Employee {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS', name: 'employee_id' })
  employeeId: number;

  @Column({ name: 'first_name', type: 'varchar', length: 60 })
  firstName: string;

  @Column({ name: 'last_name', type: 'varchar', length: 60 })
  lastName: string;

  @Column({ name: 'role_id', type: 'int' })
  roleId: number;

  @ManyToOne(() => Role, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'role_id' })
  role: Role;

  @Column({ name: 'contact_number', type: 'varchar', length: 20, nullable: true })
  contactNumber: string | null;

  @Column({ type: 'varchar', length: 120, unique: true })
  email: string;

  // select:false => never returned by normal queries (use addSelect when logging in)
  @Column({ name: 'password_hash', type: 'varchar', length: 255, nullable: true, select: false })
  passwordHash: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;
}
