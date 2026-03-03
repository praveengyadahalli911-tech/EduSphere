import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('learning_paths')
export class LearningPath {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  userId: string;

  @Column('uuid')
  courseId: string;

  @Column({ type: 'jsonb', nullable: true })
  personalizedContent: Array<{
    lessonId: string;
    recommendedOrder: number;
    reason: string;
    difficulty: string;
    estimatedTime: number;
    completed: boolean;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  skillAssessment: {
    currentSkills: Array<{ skill: string; level: number }>;
    targetSkills: Array<{ skill: string; level: number }>;
    gaps: Array<{ skill: string; currentLevel: number; targetLevel: number }>;
    overallProgress: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  interventionHistory: Array<{
    date: Date;
    type: string;
    message: string;
    action: string;
    result?: string;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  predictions: {
    completionProbability: number;
    estimatedCompletionDate: Date;
    dropoutRisk: number; // 0-1
    performanceScore: number;
    learningStyle: string;
    studyPaceRecommendation: string;
  };

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, (user) => user.learningPaths, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;
}
