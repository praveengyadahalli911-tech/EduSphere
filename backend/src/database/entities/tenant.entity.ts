import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { User } from './user.entity';
import { Course } from './course.entity';

@Entity('tenants')
export class Tenant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ length: 100, unique: true })
  subdomain: string;

  @Column({ type: 'jsonb', nullable: true })
  brandingConfig: {
    logoUrl?: string;
    faviconUrl?: string;
    primaryColor?: string;
    secondaryColor?: string;
    fontFamily?: string;
    customCss?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  featureFlags: {
    aiRecommendations?: boolean;
    compliance?: boolean;
    careerIntelligence?: boolean;
    crossInstitution?: boolean;
    gamification?: boolean;
    certificates?: boolean;
    videoConferencing?: boolean;
  };

  @Column({ type: 'jsonb', nullable: true })
  complianceSettings: {
    standards?: string[];
    reportingFrequency?: string;
    auditTrailEnabled?: boolean;
  };

  @Column({ type: 'jsonb', nullable: true })
  contactInfo: {
    email?: string;
    phone?: string;
    address?: string;
    website?: string;
  };

  @Column({ default: 'active' })
  status: string; // active, suspended, trial, cancelled

  @Column({ nullable: true })
  subscriptionPlan: string; // starter, growth, enterprise

  @Column({ type: 'int', default: 1000 })
  maxUsers: number;

  @Column({ type: 'int', default: 100 })
  maxCourses: number;

  @Column({ type: 'bigint', default: 10737418240 }) // 10GB
  maxStorageBytes: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => User, (user) => user.tenant)
  users: User[];

  @OneToMany(() => Course, (course) => course.tenant)
  courses: Course[];
}
