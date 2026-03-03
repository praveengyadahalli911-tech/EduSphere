import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ComplianceController } from './compliance.controller';
import { ComplianceService } from './compliance.service';
import { Tenant, Course, Enrollment, User, Certificate } from '../../database/entities';

@Module({
  imports: [TypeOrmModule.forFeature([Tenant, Course, Enrollment, User, Certificate])],
  controllers: [ComplianceController],
  providers: [ComplianceService],
  exports: [ComplianceService],
})
export class ComplianceModule {}
