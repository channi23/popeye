import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Run } from '../runs/run.entity';

@Entity('generated_files')
export class GeneratedFile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Run, (run) => run.files, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'run_id' })
  run: Run;

  @Column({ name: 'run_id' })
  runId: string;

  @Column({ name: 'file_path' })
  filePath: string;

  @Column('text')
  content: string;

  @Index()
  @Column({ name: 'prompt_hash', length: 16 })
  promptHash: string;

  @Column({ default: false })
  injected: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
