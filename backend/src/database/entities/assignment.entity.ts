import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('assignments')
export class Assignment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  courseId: string;

  @Column('uuid')
  lessonId: string;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', nullable: true })
  instructions: string;

  @Column({ type: 'int', default: 100 })
  totalPoints: number;

  @Column({ type: 'timestamp', nullable: true })
  dueDate: Date;

  @Column({ default: true })
  allowLateSubmission: boolean;

  @Column({ type: 'int', default: 0 })
  latePenaltyPercent: number;

  @Column({ type: 'int', default: 1 })
  maxSubmissions: number;

  @Column({ type: 'simple-array', nullable: true })
  allowedFileTypes: string[]; // pdf, docx, zip, etc.

  @Column({ type: 'int', default: 10485760 }) // 10MB
  maxFileSizeBytes: number;

  @Column({ type: 'jsonb', nullable: true })
  rubric: Array<{
    criteria: string;
    description: string;
    maxPoints: number;
    levels: Array<{
      label: string;
      points: number;
      description: string;
    }>;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  attachments: Array<{
    name: string;
    url: string;
    type: string;
  }>;

  @Column({ default: true })
  isPublished: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
