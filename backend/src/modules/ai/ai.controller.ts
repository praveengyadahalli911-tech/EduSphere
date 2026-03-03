import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../../database/entities';
import { AiService } from './ai.service';

@ApiTags('AI')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('recommendations')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Get AI-powered course recommendations for current student' })
  getRecommendations(
    @CurrentUser('id') userId: string,
    @CurrentUser('tenantId') tenantId: string,
    @Query('limit') limit?: number,
  ) {
    return this.aiService.getRecommendations(userId, tenantId, limit || 10);
  }

  @Post('learning-path/:courseId')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Generate personalized learning path for a course' })
  generateLearningPath(
    @CurrentUser('id') userId: string,
    @Param('courseId', ParseUUIDPipe) courseId: string,
  ) {
    return this.aiService.generateLearningPath(userId, courseId);
  }

  @Get('risk-analysis')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Get student dropout risk analysis' })
  getStudentRiskAnalysis(@CurrentUser('tenantId') tenantId: string) {
    return this.aiService.getStudentRiskAnalysis(tenantId);
  }

  @Get('skill-gap/:userId')
  @ApiOperation({ summary: 'Get skill gap analysis for a student' })
  getSkillGapAnalysis(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.aiService.getSkillGapAnalysis(userId);
  }

  @Get('skill-gap')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Get own skill gap analysis' })
  getMySkillGap(@CurrentUser('id') userId: string) {
    return this.aiService.getSkillGapAnalysis(userId);
  }
}
