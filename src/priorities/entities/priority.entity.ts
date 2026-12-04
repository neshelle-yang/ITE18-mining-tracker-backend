import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('priority')
export class Priority {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS', name: 'priority_id' })
  priorityId: number;

  @Column({ name: 'priority_level', type: 'varchar', length: 20, unique: true })
  priorityLevel: string;
}
