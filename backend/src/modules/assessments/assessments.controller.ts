import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../../database/entities';
import { AssessmentsService } from './assessments.service';
import { CreateQuizDto } from './dto/create-quiz.dto';
import { SubmitQuizDto } from './dto/submit-quiz.dto';
import { CreateAssignmentDto } from './dto/create-assignment.dto';
import { SubmitAssignmentDto } from './dto/submit-assignment.dto';

@ApiTags('Assessments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('assessments')
export class AssessmentsController {
  constructor(private readonly assessmentsService: AssessmentsService) {}

  // ── Quiz Endpoints ─────────────────────────────────

  @Post('quizzes/:courseId')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Create a quiz for a course' })
  createQuiz(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Body() dto: CreateQuizDto,
  ) {
    return this.assessmentsService.createQuiz(dto, courseId);
  }

  @Get('quizzes/course/:courseId')
  @ApiOperation({ summary: 'Get all quizzes for a course' })
  getQuizzesByCourse(@Param('courseId', ParseUUIDPipe) courseId: string) {
    return this.assessmentsService.getQuizzesByCourse(courseId);
  }

  @Get('quizzes/:quizId')
  @ApiOperation({ summary: 'Get a quiz by ID (answers hidden for students)' })
  getQuiz(
    @Param('quizId', ParseUUIDPipe) quizId: string,
    @CurrentUser() user: any,
  ) {
    const hideAnswers = user.role === UserRole.STUDENT;
    return this.assessmentsService.getQuizById(quizId, hideAnswers);
  }

  @Put('quizzes/:quizId')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Update a quiz' })
  updateQuiz(
    @Param('quizId', ParseUUIDPipe) quizId: string,
    @Body() dto: Partial<CreateQuizDto>,
  ) {
    return this.assessmentsService.updateQuiz(quizId, dto);
  }

  @Delete('quizzes/:quizId')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Delete a quiz' })
  deleteQuiz(@Param('quizId', ParseUUIDPipe) quizId: string) {
    return this.assessmentsService.deleteQuiz(quizId);
  }

  @Post('quizzes/:quizId/submit')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Submit quiz answers for auto-grading' })
  submitQuiz(
    @Param('quizId', ParseUUIDPipe) quizId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SubmitQuizDto,
  ) {
    return this.assessmentsService.submitQuiz(quizId, userId, dto);
  }

  @Get('quizzes/:quizId/attempts')
  @ApiOperation({ summary: 'Get quiz attempts for current user' })
  getMyAttempts(
    @Param('quizId', ParseUUIDPipe) quizId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.assessmentsService.getQuizAttempts(quizId, userId);
  }

  @Get('quizzes/:quizId/analytics')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Get quiz analytics (instructor/admin)' })
  getQuizAnalytics(@Param('quizId', ParseUUIDPipe) quizId: string) {
    return this.assessmentsService.getQuizAnalytics(quizId);
  }

  // ── Assignment Endpoints ───────────────────────────

  @Post('assignments/:courseId')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Create an assignment for a course' })
  createAssignment(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Body() dto: CreateAssignmentDto,
  ) {
    return this.assessmentsService.createAssignment(dto, courseId);
  }

  @Get('assignments/course/:courseId')
  @ApiOperation({ summary: 'Get all assignments for a course' })
  getAssignmentsByCourse(@Param('courseId', ParseUUIDPipe) courseId: string) {
    return this.assessmentsService.getAssignmentsByCourse(courseId);
  }

  @Get('assignments/:assignmentId')
  @ApiOperation({ summary: 'Get assignment details' })
  getAssignment(@Param('assignmentId', ParseUUIDPipe) assignmentId: string) {
    return this.assessmentsService.getAssignmentById(assignmentId);
  }

  @Post('assignments/:assignmentId/submit')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Submit an assignment' })
  submitAssignment(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SubmitAssignmentDto,
  ) {
    return this.assessmentsService.submitAssignment(assignmentId, userId, dto);
  }

  @Put('assignments/submissions/:submissionId/grade')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Grade an assignment submission' })
  gradeAssignment(
    @Param('submissionId', ParseUUIDPipe) submissionId: string,
    @CurrentUser('id') graderId: string,
    @Body() body: { score: number; feedback: string },
  ) {
    return this.assessmentsService.gradeAssignment(
      submissionId,
      graderId,
      body.score,
      body.feedback,
    );
  }
}
