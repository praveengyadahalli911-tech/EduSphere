import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('assignment_submissions')
export class AssignmentSubmission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  assignmentId: string;

  @Column('uuid')
  userId: string;

  @Column({ type: 'text', nullable: true })
  content: string;

  @Column({ type: 'jsonb', nullable: true })
  files: Array<{
    name: string;
    url: string;
    type: string;
    size: number;
  }>;

  @Column({ type: 'int', default: 1 })
  submissionNumber: number;

  @Column({ default: 'submitted' })
  status: string; // draft, submitted, graded, returned

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  score: number;

  @Column({ type: 'text', nullable: true })
  feedbackText: string;

  @Column({ type: 'jsonb', nullable: true })
  rubricScores: Array<{
    criteria: string;
    points: number;
    comment: string;
  }>;

  @Column({ type: 'timestamp', nullable: true })
  gradedAt: Date;

  @Column({ nullable: true })
  gradedBy: string;

  @Column({ default: false })
  isLate: boolean;

  @CreateDateColumn()
  submittedAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
