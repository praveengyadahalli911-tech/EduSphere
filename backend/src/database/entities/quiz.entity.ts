import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Course } from './course.entity';
import { QuizAttempt } from './quiz-attempt.entity';

@Entity('quizzes')
export class Quiz {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  courseId: string;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', nullable: true })
  instructions: string;

  @Column({ nullable: true })
  lessonId: string; // linked to a specific lesson

  @Column({ type: 'int', default: 0 })
  timeLimitMinutes: number; // 0 = no limit

  @Column({ type: 'int', default: 1 })
  maxAttempts: number; // 0 = unlimited

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 70 })
  passingScore: number; // percentage

  @Column({ type: 'int', default: 0 })
  totalPoints: number;

  @Column({ type: 'int', default: 0 })
  totalQuestions: number;

  @Column({ default: true })
  shuffleQuestions: boolean;

  @Column({ default: true })
  shuffleOptions: boolean;

  @Column({ default: false })
  showCorrectAnswers: boolean; // after submission

  @Column({ default: true })
  showScore: boolean; // after submission

  @Column({ default: true })
  isPublished: boolean;

  @Column({ type: 'jsonb' })
  questions: Array<{
    id: string;
    type: 'mcq' | 'true_false' | 'fill_blank' | 'essay' | 'matching';
    question: string;
    options?: Array<{
      id: string;
      text: string;
      isCorrect: boolean;
    }>;
    correctAnswer?: string;
    explanation?: string;
    points: number;
    imageUrl?: string;
    difficulty?: 'easy' | 'medium' | 'hard';
  }>;

  @Column({ type: 'int', default: 0 })
  orderIndex: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @OneToMany(() => QuizAttempt, (attempt) => attempt.quiz)
  attempts: QuizAttempt[];
}
