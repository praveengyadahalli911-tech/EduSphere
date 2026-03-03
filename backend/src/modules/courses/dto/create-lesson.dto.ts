import { IsString, IsOptional, IsNumber, IsBoolean, IsEnum, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ContentType } from '../../../database/entities/lesson.entity';

export class CreateLessonDto {
  @ApiProperty({ example: 'Lesson 1: Welcome' })
  @IsString()
  title: string;

  @ApiProperty({
    enum: ContentType,
    example: ContentType.VIDEO,
  })
  @IsEnum(ContentType)
  contentType: ContentType;

  @ApiPropertyOptional({ example: 'Lesson text or HTML content.' })
  @IsString()
  @IsOptional()
  contentBody?: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/video.mp4' })
  @IsString()
  @IsOptional()
  contentUrl?: string;

  @ApiProperty({ example: 10, description: 'Duration in minutes' })
  @IsNumber()
  durationMinutes: number;

  @ApiProperty({ example: 0 })
  @IsNumber()
  orderIndex: number;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;

  @ApiPropertyOptional({ type: [Object] })
  @IsArray()
  @IsOptional()
  attachments?: any[];

  @ApiPropertyOptional()
  @IsOptional()
  metadata?: Record<string, any>;
}
