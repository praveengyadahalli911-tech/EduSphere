import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { ComplianceService } from './compliance.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../../database/entities';

@ApiTags('Compliance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('compliance')
export class ComplianceController {
  constructor(private readonly complianceService: ComplianceService) {}

  @Get(':tenantId/overview')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get compliance overview for a tenant' })
  getOverview(@Param('tenantId') tenantId: string) {
    return this.complianceService.getComplianceOverview(tenantId);
  }

  @Get(':tenantId/audit-trail')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get audit trail' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  getAuditTrail(
    @Param('tenantId') tenantId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.complianceService.getAuditTrail(tenantId, {
      startDate,
      endDate,
      page,
      limit,
    });
  }

  @Get(':tenantId/courses')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Course compliance report' })
  getCourseReport(@Param('tenantId') tenantId: string) {
    return this.complianceService.getCourseComplianceReport(tenantId);
  }

  @Get(':tenantId/students')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Student compliance report' })
  @ApiQuery({ name: 'courseId', required: false })
  getStudentReport(
    @Param('tenantId') tenantId: string,
    @Query('courseId') courseId?: string,
  ) {
    return this.complianceService.getStudentComplianceReport(tenantId, { courseId });
  }

  @Patch(':tenantId/settings')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update compliance settings' })
  updateSettings(
    @Param('tenantId') tenantId: string,
    @Body() settings: Record<string, any>,
  ) {
    return this.complianceService.updateComplianceSettings(tenantId, settings);
  }

  @Get('certificates/:certificateId/verify')
  @ApiOperation({ summary: 'Verify a certificate' })
  verifyCertificate(@Param('certificateId') certificateId: string) {
    return this.complianceService.verifyCertificate(certificateId);
  }

  @Get(':tenantId/export')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Export compliance data' })
  exportData(@Param('tenantId') tenantId: string) {
    return this.complianceService.exportComplianceData(tenantId);
  }
}
