import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './user.entity';
import { Quiz } from './quiz.entity';

@Entity('quiz_attempts')
@Index(['userId', 'quizId'])
export class QuizAttempt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  userId: string;

  @Column('uuid')
  quizId: string;

  @Column({ type: 'jsonb' })
  answers: Array<{
    questionId: string;
    selectedOptionId?: string;
    textAnswer?: string;
    isCorrect?: boolean;
    pointsEarned: number;
  }>;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  score: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  totalPoints: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  percentage: number;

  @Column({ default: false })
  passed: boolean;

  @Column({ type: 'int', default: 0 })
  timeSpentSeconds: number;

  @Column({ type: 'int', default: 1 })
  attemptNumber: number;

  @Column({ default: 'completed' })
  status: string; // in_progress, completed, timed_out

  @Column({ type: 'jsonb', nullable: true })
  feedback: {
    overall?: string;
    strengths?: string[];
    weaknesses?: string[];
    recommendations?: string[];
  };

  @Column({ type: 'timestamp', nullable: true })
  startedAt: Date;

  @CreateDateColumn()
  submittedAt: Date;

  // Relations
  @ManyToOne(() => User, (user) => user.quizAttempts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => Quiz, (quiz) => quiz.attempts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'quizId' })
  quiz: Quiz;
}
