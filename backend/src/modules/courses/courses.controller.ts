import {
  Controller, Get, Post, Put, Delete,
  Body, Param, Query, UseGuards,
  ParseUUIDPipe, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { QueryCoursesDto } from './dto/query-courses.dto';
import { CreateModuleDto } from './dto/create-module.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../../database/entities';

@ApiTags('Courses')
@Controller('courses')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  // ── Course endpoints ─────────────────────────────

  @Post()
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Create a new course' })
  async createCourse(@Body() dto: CreateCourseDto, @CurrentUser() user: any) {
    return this.coursesService.createCourse(dto, user.id, user.tenantId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all courses with filters and pagination' })
  async findAll(@CurrentUser('tenantId') tenantId: string, @Query() query: QueryCoursesDto) {
    return this.coursesService.findAllCourses(tenantId, query);
  }

  @Get('stats')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Get course statistics' })
  async getStats(@CurrentUser('tenantId') tenantId: string) {
    return this.coursesService.getCourseStats(tenantId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get course by ID with full content' })
  async findById(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('includeContent') includeContent: boolean,
  ) {
    return this.coursesService.findCourseById(id, includeContent);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Update course' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCourseDto,
    @CurrentUser() user: any,
  ) {
    return this.coursesService.updateCourse(id, dto, user.id, user.role);
  }

  @Post(':id/publish')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Publish a course' })
  async publish(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.coursesService.publishCourse(id, user.id, user.role);
  }

  @Post(':id/archive')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Archive a course' })
  async archive(@Param('id', ParseUUIDPipe) id: string) {
    return this.coursesService.archiveCourse(id);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a course' })
  async delete(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.coursesService.deleteCourse(id, user.id, user.role);
  }

  // ── Module endpoints ─────────────────────────────

  @Post(':courseId/modules')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Add a module to a course' })
  async createModule(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Body() dto: CreateModuleDto,
  ) {
    return this.coursesService.createModule(courseId, dto);
  }

  @Put('modules/:moduleId')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Update a module' })
  async updateModule(
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @Body() dto: Partial<CreateModuleDto>,
  ) {
    return this.coursesService.updateModule(moduleId, dto);
  }

  @Delete('modules/:moduleId')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a module' })
  async deleteModule(@Param('moduleId', ParseUUIDPipe) moduleId: string) {
    return this.coursesService.deleteModule(moduleId);
  }

  @Post(':courseId/modules/reorder')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Reorder modules in a course' })
  async reorderModules(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Body() body: { moduleIds: string[] },
  ) {
    return this.coursesService.reorderModules(courseId, body.moduleIds);
  }

  // ── Lesson endpoints ─────────────────────────────

  @Post('modules/:moduleId/lessons')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Add a lesson to a module' })
  async createLesson(
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @Body() dto: CreateLessonDto,
  ) {
    return this.coursesService.createLesson(moduleId, dto);
  }

  @Put('lessons/:lessonId')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Update a lesson' })
  async updateLesson(
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Body() dto: Partial<CreateLessonDto>,
  ) {
    return this.coursesService.updateLesson(lessonId, dto);
  }

  @Delete('lessons/:lessonId')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a lesson' })
  async deleteLesson(@Param('lessonId', ParseUUIDPipe) lessonId: string) {
    return this.coursesService.deleteLesson(lessonId);
  }
}
