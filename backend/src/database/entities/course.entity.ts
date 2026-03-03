import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { Tenant } from './tenant.entity';
import { User } from './user.entity';
import { Module } from './module.entity';
import { Enrollment } from './enrollment.entity';

export enum CourseStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

export enum DifficultyLevel {
  BEGINNER = 'beginner',
  INTERMEDIATE = 'intermediate',
  ADVANCED = 'advanced',
  EXPERT = 'expert',
}

@Entity('courses')
@Index(['tenantId', 'status'])
export class Course {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  tenantId: string;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', nullable: true })
  shortDescription: string;

  @Column('uuid')
  instructorId: string;

  @Column({ length: 100, nullable: true })
  category: string;

  @Column({ length: 100, nullable: true })
  subcategory: string;

  @Column({ type: 'simple-array', nullable: true })
  tags: string[];

  @Column({ nullable: true })
  thumbnailUrl: string;

  @Column({ nullable: true })
  previewVideoUrl: string;

  @Column({
    type: 'enum',
    enum: DifficultyLevel,
    default: DifficultyLevel.BEGINNER,
  })
  difficulty: DifficultyLevel;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  price: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  discountPrice: number;

  @Column({ length: 10, default: 'USD' })
  currency: string;

  @Column({
    type: 'enum',
    enum: CourseStatus,
    default: CourseStatus.DRAFT,
  })
  status: CourseStatus;

  @Column({ type: 'int', default: 0 })
  estimatedDurationHours: number;

  @Column({ type: 'int', default: 0 })
  totalModules: number;

  @Column({ type: 'int', default: 0 })
  totalLessons: number;

  @Column({ type: 'int', default: 0 })
  totalEnrollments: number;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  averageRating: number;

  @Column({ type: 'int', default: 0 })
  totalRatings: number;

  @Column({ type: 'int', nullable: true })
  maxStudents: number;

  @Column({ type: 'simple-array', nullable: true })
  prerequisites: string[];

  @Column({ type: 'simple-array', nullable: true })
  learningObjectives: string[];

  @Column({ type: 'simple-array', nullable: true })
  targetAudience: string[];

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    language?: string;
    certificate?: boolean;
    certificateTemplateId?: string;
    selfPaced?: boolean;
    startDate?: Date;
    endDate?: Date;
    enrollmentDeadline?: Date;
    completionCriteria?: {
      minProgress?: number;
      minQuizScore?: number;
      requiredAssignments?: boolean;
    };
  };

  @Column({ type: 'jsonb', nullable: true })
  complianceData: {
    accreditationIds?: string[];
    standards?: string[];
    creditHours?: number;
    approvedBy?: string;
    approvalDate?: Date;
  };

  @Column({ default: false })
  isFeatured: boolean;

  @Column({ type: 'timestamp', nullable: true })
  publishedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Tenant, (tenant) => tenant.courses)
  @JoinColumn({ name: 'tenantId' })
  tenant: Tenant;

  @ManyToOne(() => User, (user) => user.taughtCourses)
  @JoinColumn({ name: 'instructorId' })
  instructor: User;

  @OneToMany(() => Module, (module) => module.course)
  modules: Module[];

  @OneToMany(() => Enrollment, (enrollment) => enrollment.course)
  enrollments: Enrollment[];
}
