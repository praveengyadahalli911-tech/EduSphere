import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('certificates')
export class Certificate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  tenantId: string;

  @Column('uuid')
  userId: string;

  @Column('uuid')
  courseId: string;

  @Column('uuid')
  enrollmentId: string;

  @Column({ length: 100, unique: true })
  certificateNumber: string;

  @Column({ length: 255 })
  studentName: string;

  @Column({ length: 255 })
  courseName: string;

  @Column({ length: 255, nullable: true })
  instructorName: string;

  @Column({ length: 255, nullable: true })
  institutionName: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  finalScore: number;

  @Column({ nullable: true })
  grade: string;

  @Column({ type: 'int', nullable: true })
  totalHours: number;

  @Column({ nullable: true })
  templateId: string;

  @Column({ nullable: true })
  certificateUrl: string; // PDF/image URL

  @Column({ nullable: true })
  verificationUrl: string;

  @Column({ type: 'jsonb', nullable: true })
  customFields: Record<string, any>;

  @Column({ type: 'timestamp' })
  issuedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  expiresAt: Date;

  @Column({ default: true })
  isValid: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
