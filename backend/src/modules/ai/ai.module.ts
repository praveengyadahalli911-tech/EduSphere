import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import {
  User,
  Course,
  Enrollment,
  LearningPath,
  QuizAttempt,
  AnalyticsEvent,
  Lesson,
} from '../../database/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Course,
      Enrollment,
      LearningPath,
      QuizAttempt,
      AnalyticsEvent,
      Lesson,
    ]),
  ],
  controllers: [AiController],
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}
