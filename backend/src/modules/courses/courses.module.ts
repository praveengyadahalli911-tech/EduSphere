import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { Course, Module as CourseModule, Lesson, Enrollment } from '../../database/entities';

@Module({
  imports: [TypeOrmModule.forFeature([Course, CourseModule, Lesson, Enrollment])],
  controllers: [CoursesController],
  providers: [CoursesService],
  exports: [CoursesService],
})
export class CoursesModule {}
