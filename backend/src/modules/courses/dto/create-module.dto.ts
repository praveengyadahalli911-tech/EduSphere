import { IsString, IsOptional, IsNumber, IsBoolean, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class UnlockCriteriaDto {
  @IsString()
  @IsOptional()
  type?: 'none' | 'sequential' | 'date' | 'score';

  @IsString()
  @IsOptional()
  requiredModuleId?: string;

  @IsOptional()
  unlockDate?: Date;

  @IsNumber()
  @IsOptional()
  requiredScore?: number;
}

export class CreateModuleDto {
  @ApiProperty({ example: 'Module 1: Introduction' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ example: 'Getting started with the basics' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 0 })
  @IsNumber()
  orderIndex: number;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;

  @ApiPropertyOptional({ description: 'Unlock criteria for the module' })
  @ValidateNested()
  @Type(() => UnlockCriteriaDto)
  @IsOptional()
  unlockCriteria?: {
    type?: 'none' | 'sequential' | 'date' | 'score';
    requiredModuleId?: string;
    unlockDate?: Date;
    requiredScore?: number;
  };
}
