import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Prompt } from '../prompts/prompt.entity';
import { GeneratedFile } from '../files/generated-file.entity';

@Entity('runs')
export class Run {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Prompt, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'prompt_id' })
  prompt: Prompt;

  @Column({ name: 'prompt_id' })
  promptId: string;

  @Column({ name: 'project_id' })
  projectId: string;

  @Column({ nullable: true })
  label?: string;

  @OneToMany(() => GeneratedFile, (file) => file.run)
  files: GeneratedFile[];

  @CreateDateColumn()
  createdAt: Date;
}
