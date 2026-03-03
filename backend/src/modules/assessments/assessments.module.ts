import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AssessmentsController } from './assessments.controller';
import { AssessmentsService } from './assessments.service';
import { Quiz, QuizAttempt, Enrollment, Assignment, AssignmentSubmission } from '../../database/entities';

@Module({
  imports: [TypeOrmModule.forFeature([Quiz, QuizAttempt, Enrollment, Assignment, AssignmentSubmission])],
  controllers: [AssessmentsController],
  providers: [AssessmentsService],
  exports: [AssessmentsService],
})
export class AssessmentsModule {}
