import {
  Controller,
  Get,
  Post,
  Body,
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
import { AnalyticsService } from './analytics.service';

@ApiTags('Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('dashboard/admin')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get admin dashboard analytics' })
  getAdminDashboard(@CurrentUser('tenantId') tenantId: string) {
    return this.analyticsService.getAdminDashboard(tenantId);
  }

  @Get('dashboard/instructor')
  @Roles(UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Get instructor dashboard analytics' })
  getInstructorDashboard(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('id') instructorId: string,
  ) {
    return this.analyticsService.getInstructorDashboard(tenantId, instructorId);
  }

  @Get('dashboard/student')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Get student dashboard analytics' })
  getStudentDashboard(@CurrentUser('id') userId: string) {
    return this.analyticsService.getStudentDashboard(userId);
  }

  @Get('courses/:courseId')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Get detailed course analytics' })
  getCourseAnalytics(@Param('courseId', ParseUUIDPipe) courseId: string) {
    return this.analyticsService.getCourseAnalytics(courseId);
  }

  @Post('events')
  @ApiOperation({ summary: 'Track a user event (lesson view, quiz start, etc.)' })
  trackEvent(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() body: { eventType: string; eventData: Record<string, any> },
  ) {
    return this.analyticsService.trackEvent(
      tenantId,
      userId,
      body.eventType,
      body.eventData,
    );
  }
}
