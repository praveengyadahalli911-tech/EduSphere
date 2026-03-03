import { IsString, IsOptional, IsObject, IsNumber, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTenantDto {
  @ApiProperty({ example: 'Acme University' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'acme-university' })
  @IsString()
  subdomain: string;

  @ApiPropertyOptional({ example: 'acme-university' })
  @IsString()
  @IsOptional()
  slug?: string;

  @ApiPropertyOptional({ example: 'contact@acme.edu' })
  @IsString()
  @IsOptional()
  contactEmail?: string;

  @ApiPropertyOptional({ example: '+1-555-0100' })
  @IsString()
  @IsOptional()
  contactPhone?: string;

  @ApiPropertyOptional({ example: 'enterprise' })
  @IsString()
  @IsOptional()
  subscriptionPlan?: string;

  @ApiPropertyOptional()
  @IsObject()
  @IsOptional()
  brandingConfig?: Record<string, any>;

  @ApiPropertyOptional()
  @IsObject()
  @IsOptional()
  featureFlags?: Record<string, boolean>;

  @ApiPropertyOptional({ example: 500 })
  @IsNumber()
  @IsOptional()
  maxUsers?: number;

  @ApiPropertyOptional({ example: 100 })
  @IsNumber()
  @IsOptional()
  maxCourses?: number;

  @ApiPropertyOptional({ example: 53687091200 })
  @IsNumber()
  @IsOptional()
  maxStorage?: number;
}
