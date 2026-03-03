import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './user.entity';
import { Course } from './course.entity';

export enum EnrollmentStatus {
  NOT_STARTED = 'not_started',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  DROPPED = 'dropped',
  SUSPENDED = 'suspended',
}

@Entity('enrollments')
@Index(['userId', 'courseId'], { unique: true })
export class Enrollment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  userId: string;

  @Column('uuid')
  courseId: string;

  @Column({
    type: 'enum',
    enum: EnrollmentStatus,
    default: EnrollmentStatus.NOT_STARTED,
  })
  status: EnrollmentStatus;

  @Column({ type: 'int', default: 0 })
  progressPercentage: number;

  @Column({ type: 'jsonb', nullable: true })
  completedLessons: string[]; // lesson IDs

  @Column({ type: 'jsonb', nullable: true })
  completedModules: string[]; // module IDs

  @Column({ type: 'int', default: 0 })
  totalTimeSpentMinutes: number;

  @Column({ type: 'timestamp', nullable: true })
  lastAccessedAt: Date;

  @Column({ nullable: true })
  lastLessonId: string; // resume from here

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  averageQuizScore: number;

  @Column({ type: 'int', nullable: true })
  rating: number; // 1-5

  @Column({ type: 'text', nullable: true })
  review: string;

  @Column({ nullable: true })
  certificateUrl: string;

  @Column({ nullable: true })
  certificateIssuedAt: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  paidAmount: number;

  @Column({ nullable: true })
  paymentId: string;

  @Column({ type: 'timestamp', nullable: true })
  completedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  droppedAt: Date;

  @CreateDateColumn()
  enrolledAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, (user) => user.enrollments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => Course, (course) => course.enrollments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId' })
  course: Course;
}
