import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('analytics_events')
@Index(['tenantId', 'eventType', 'createdAt'])
@Index(['userId', 'eventType'])
export class AnalyticsEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  tenantId: string;

  @Column('uuid')
  userId: string;

  @Column({ length: 100 })
  eventType: string; // page_view, lesson_start, lesson_complete, quiz_start, quiz_submit, login, logout, etc.

  @Column({ type: 'jsonb', nullable: true })
  eventData: {
    courseId?: string;
    moduleId?: string;
    lessonId?: string;
    quizId?: string;
    duration?: number;
    score?: number;
    device?: string;
    browser?: string;
    os?: string;
    [key: string]: any;
  };

  @Column({ nullable: true })
  ipAddress: string;

  @Column({ nullable: true })
  userAgent: string;

  @Column({ nullable: true })
  sessionId: string;

  @CreateDateColumn()
  createdAt: Date;
}
