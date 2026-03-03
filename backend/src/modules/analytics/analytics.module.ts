import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import {
  AnalyticsEvent,
  Enrollment,
  Course,
  User,
  QuizAttempt,
  LearningPath,
} from '../../database/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([AnalyticsEvent, Enrollment, Course, User, QuizAttempt, LearningPath]),
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
