import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Course, CourseStatus, Module, Lesson, Enrollment } from '../../database/entities';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { QueryCoursesDto } from './dto/query-courses.dto';
import { CreateModuleDto } from './dto/create-module.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(Module)
    private readonly moduleRepository: Repository<Module>,
    @InjectRepository(Lesson)
    private readonly lessonRepository: Repository<Lesson>,
    @InjectRepository(Enrollment)
    private readonly enrollmentRepository: Repository<Enrollment>,
  ) {}

  // ── Course CRUD ──────────────────────────────────────

  async createCourse(dto: CreateCourseDto, instructorId: string, tenantId: string): Promise<Course> {
    const course = this.courseRepository.create({
      ...dto,
      instructorId,
      tenantId,
      status: CourseStatus.DRAFT,
    });
    return this.courseRepository.save(course);
  }

  async findAllCourses(tenantId: string, query: QueryCoursesDto) {
    const {
      page = 1,
      limit = 20,
      category,
      status,
      difficulty,
      search,
      instructorId,
      isFeatured,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const qb = this.courseRepository
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .where('course.tenantId = :tenantId', { tenantId })
      .select([
        'course.id', 'course.title', 'course.shortDescription', 'course.category',
        'course.subcategory', 'course.thumbnailUrl', 'course.difficulty', 'course.price',
        'course.discountPrice', 'course.status', 'course.estimatedDurationHours',
        'course.totalModules', 'course.totalLessons', 'course.totalEnrollments',
        'course.averageRating', 'course.totalRatings', 'course.isFeatured',
        'course.tags', 'course.publishedAt', 'course.createdAt',
        'instructor.id', 'instructor.firstName', 'instructor.lastName',
        'instructor.avatarUrl', 'instructor.email',
      ]);

    if (status) {
      qb.andWhere('course.status = :status', { status });
    }

    if (category) {
      qb.andWhere('course.category = :category', { category });
    }

    if (difficulty) {
      qb.andWhere('course.difficulty = :difficulty', { difficulty });
    }

    if (search) {
      qb.andWhere(
        '(course.title ILIKE :search OR course.description ILIKE :search OR course.tags::text ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (instructorId) {
      qb.andWhere('course.instructorId = :instructorId', { instructorId });
    }

    if (isFeatured !== undefined) {
      qb.andWhere('course.isFeatured = :isFeatured', { isFeatured });
    }

    qb.orderBy(`course.${sortBy}`, sortOrder as 'ASC' | 'DESC');
    qb.skip((page - 1) * limit).take(limit);

    const [courses, total] = await qb.getManyAndCount();

    return {
      data: courses,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findCourseById(id: string, includeContent = false): Promise<Course> {
    const qb = this.courseRepository
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor');

    if (includeContent) {
      qb.leftJoinAndSelect('course.modules', 'modules')
        .leftJoinAndSelect('modules.lessons', 'lessons')
        .addOrderBy('modules.orderIndex', 'ASC')
        .addOrderBy('lessons.orderIndex', 'ASC');
    }

    qb.where('course.id = :id', { id })
      .select([
        'course', 'instructor.id', 'instructor.firstName', 'instructor.lastName',
        'instructor.avatarUrl', 'instructor.email', 'instructor.bio',
        ...(includeContent ? ['modules', 'lessons'] : []),
      ]);

    const course = await qb.getOne();

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return course;
  }

  async updateCourse(id: string, dto: UpdateCourseDto, userId: string, userRole: string): Promise<Course> {
    const course = await this.findCourseById(id);

    if (userRole !== 'admin' && course.instructorId !== userId) {
      throw new ForbiddenException('You can only update your own courses');
    }

    Object.assign(course, dto);
    return this.courseRepository.save(course);
  }

  async publishCourse(id: string, userId: string, userRole: string): Promise<Course> {
    const course = await this.findCourseById(id, true);

    if (userRole !== 'admin' && course.instructorId !== userId) {
      throw new ForbiddenException('You can only publish your own courses');
    }

    // Validate course has required content
    if (!course.modules || course.modules.length === 0) {
      throw new BadRequestException('Course must have at least one module before publishing');
    }

    const totalLessons = course.modules.reduce(
      (sum, m) => sum + (m.lessons?.length || 0), 0,
    );

    if (totalLessons === 0) {
      throw new BadRequestException('Course must have at least one lesson before publishing');
    }

    course.status = CourseStatus.PUBLISHED;
    course.publishedAt = new Date();
    course.totalModules = course.modules.length;
    course.totalLessons = totalLessons;

    return this.courseRepository.save(course);
  }

  async archiveCourse(id: string): Promise<Course> {
    const course = await this.findCourseById(id);
    course.status = CourseStatus.ARCHIVED;
    return this.courseRepository.save(course);
  }

  async deleteCourse(id: string, userId: string, userRole: string): Promise<void> {
    const course = await this.findCourseById(id);

    if (userRole !== 'admin' && course.instructorId !== userId) {
      throw new ForbiddenException('You can only delete your own courses');
    }

    await this.courseRepository.remove(course);
  }

  // ── Module CRUD ──────────────────────────────────────

  async createModule(courseId: string, dto: CreateModuleDto): Promise<Module> {
    const course = await this.findCourseById(courseId);

    const maxOrder = await this.moduleRepository
      .createQueryBuilder('m')
      .where('m.courseId = :courseId', { courseId })
      .select('MAX(m.orderIndex)', 'max')
      .getRawOne();

    const module = this.moduleRepository.create({
      ...dto,
      courseId,
      orderIndex: (maxOrder?.max || 0) + 1,
    });

    return this.moduleRepository.save(module) as Promise<Module>;
  }

  async updateModule(moduleId: string, dto: Partial<CreateModuleDto>): Promise<Module> {
    const module = await this.moduleRepository.findOne({ where: { id: moduleId } });
    if (!module) throw new NotFoundException('Module not found');

    Object.assign(module, dto);
    return this.moduleRepository.save(module);
  }

  async deleteModule(moduleId: string): Promise<void> {
    const result = await this.moduleRepository.delete(moduleId);
    if (result.affected === 0) throw new NotFoundException('Module not found');
  }

  async reorderModules(courseId: string, moduleIds: string[]): Promise<void> {
    for (let i = 0; i < moduleIds.length; i++) {
      await this.moduleRepository.update(moduleIds[i], { orderIndex: i + 1 });
    }
  }

  // ── Lesson CRUD ──────────────────────────────────────

  async createLesson(moduleId: string, dto: CreateLessonDto): Promise<Lesson> {
    const module = await this.moduleRepository.findOne({ where: { id: moduleId } });
    if (!module) throw new NotFoundException('Module not found');

    const maxOrder = await this.lessonRepository
      .createQueryBuilder('l')
      .where('l.moduleId = :moduleId', { moduleId })
      .select('MAX(l.orderIndex)', 'max')
      .getRawOne();

    const lesson = this.lessonRepository.create({
      ...dto,
      moduleId,
      orderIndex: (maxOrder?.max || 0) + 1,
    });

    return this.lessonRepository.save(lesson) as Promise<Lesson>;
  }

  async updateLesson(lessonId: string, dto: Partial<CreateLessonDto>): Promise<Lesson> {
    const lesson = await this.lessonRepository.findOne({ where: { id: lessonId } });
    if (!lesson) throw new NotFoundException('Lesson not found');

    Object.assign(lesson, dto);
    return this.lessonRepository.save(lesson);
  }

  async deleteLesson(lessonId: string): Promise<void> {
    const result = await this.lessonRepository.delete(lessonId);
    if (result.affected === 0) throw new NotFoundException('Lesson not found');
  }

  // ── Stats ────────────────────────────────────────────

  async getCourseStats(tenantId: string) {
    const total = await this.courseRepository.count({ where: { tenantId } });
    const published = await this.courseRepository.count({ where: { tenantId, status: CourseStatus.PUBLISHED } });
    const draft = await this.courseRepository.count({ where: { tenantId, status: CourseStatus.DRAFT } });
    const archived = await this.courseRepository.count({ where: { tenantId, status: CourseStatus.ARCHIVED } });

    const categories = await this.courseRepository
      .createQueryBuilder('course')
      .where('course.tenantId = :tenantId', { tenantId })
      .select('course.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .groupBy('course.category')
      .getRawMany();

    const totalEnrollments = await this.enrollmentRepository
      .createQueryBuilder('e')
      .leftJoin('e.course', 'course')
      .where('course.tenantId = :tenantId', { tenantId })
      .getCount();

    return {
      total,
      published,
      draft,
      archived,
      totalEnrollments,
      categories,
    };
  }
}
