import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual } from 'typeorm';
import {
  AnalyticsEvent,
  Enrollment,
  Course,
  User,
  QuizAttempt,
  UserRole,
  EnrollmentStatus,
  CourseStatus,
} from '../../database/entities';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(AnalyticsEvent)
    private readonly eventRepo: Repository<AnalyticsEvent>,
    @InjectRepository(Enrollment)
    private readonly enrollmentRepo: Repository<Enrollment>,
    @InjectRepository(Course)
    private readonly courseRepo: Repository<Course>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(QuizAttempt)
    private readonly quizAttemptRepo: Repository<QuizAttempt>,
  ) {}

  // ── Track Event ────────────────────────────────────

  async trackEvent(
    tenantId: string,
    userId: string,
    eventType: string,
    eventData: Record<string, any>,
  ) {
    const event = this.eventRepo.create({ tenantId, userId, eventType, eventData });
    return this.eventRepo.save(event);
  }

  // ── Admin Dashboard ────────────────────────────────

  async getAdminDashboard(tenantId: string) {
    const [
      totalStudents,
      totalInstructors,
      totalCourses,
      publishedCourses,
      totalEnrollments,
      activeEnrollments,
      completedEnrollments,
      recentEnrollments,
      topCourses,
      enrollmentTrend,
      revenueStats,
    ] = await Promise.all([
      this.userRepo.count({ where: { tenantId, role: UserRole.STUDENT, isActive: true } }),
      this.userRepo.count({ where: { tenantId, role: UserRole.INSTRUCTOR, isActive: true } }),
      this.courseRepo.count({ where: { tenantId } }),
      this.courseRepo.count({ where: { tenantId, status: CourseStatus.PUBLISHED } }),
      this.enrollmentRepo.count(),
      this.enrollmentRepo.count({ where: { status: EnrollmentStatus.IN_PROGRESS } }),
      this.enrollmentRepo.count({ where: { status: EnrollmentStatus.COMPLETED } }),
      this.getRecentEnrollments(tenantId, 10),
      this.getTopCourses(tenantId, 5),
      this.getEnrollmentTrend(tenantId, 30),
      this.getRevenueStats(tenantId),
    ]);

    return {
      overview: {
        totalStudents,
        totalInstructors,
        totalCourses,
        publishedCourses,
        totalEnrollments,
        activeEnrollments,
        completedEnrollments,
        completionRate:
          totalEnrollments > 0
            ? Math.round((completedEnrollments / totalEnrollments) * 100)
            : 0,
      },
      recentEnrollments,
      topCourses,
      enrollmentTrend,
      revenue: revenueStats,
    };
  }

  // ── Instructor Dashboard ───────────────────────────

  async getInstructorDashboard(tenantId: string, instructorId: string) {
    const courses = await this.courseRepo.find({
      where: { tenantId, instructorId },
    });

    const courseIds = courses.map((c) => c.id);
    if (courseIds.length === 0) {
      return {
        totalCourses: 0,
        totalStudents: 0,
        avgCompletionRate: 0,
        avgRating: 0,
        courses: [],
      };
    }

    const courseStats = await Promise.all(
      courses.map(async (course) => {
        const enrollments = await this.enrollmentRepo.find({
          where: { courseId: course.id },
        });
        const completed = enrollments.filter(
          (e) => e.status === EnrollmentStatus.COMPLETED,
        ).length;

        return {
          courseId: course.id,
          title: course.title,
          totalEnrollments: enrollments.length,
          completedEnrollments: completed,
          completionRate:
            enrollments.length > 0
              ? Math.round((completed / enrollments.length) * 100)
              : 0,
          averageProgress:
            enrollments.length > 0
              ? Math.round(
                  enrollments.reduce((sum, e) => sum + e.progressPercentage, 0) /
                    enrollments.length,
                )
              : 0,
          averageRating: Number(course.averageRating) || 0,
          status: course.status,
        };
      }),
    );

    const totalStudents = courseStats.reduce(
      (sum, c) => sum + c.totalEnrollments,
      0,
    );
    const avgCompletionRate =
      courseStats.length > 0
        ? Math.round(
            courseStats.reduce((sum, c) => sum + c.completionRate, 0) /
              courseStats.length,
          )
        : 0;

    return {
      totalCourses: courses.length,
      totalStudents,
      avgCompletionRate,
      avgRating:
        courseStats.length > 0
          ? Math.round(
              (courseStats.reduce((sum, c) => sum + c.averageRating, 0) /
                courseStats.length) *
                100,
            ) / 100
          : 0,
      courses: courseStats,
    };
  }

  // ── Student Dashboard ──────────────────────────────

  async getStudentDashboard(userId: string) {
    const enrollments = await this.enrollmentRepo.find({
      where: { userId },
      relations: ['course'],
      order: { lastAccessedAt: 'DESC' },
    });

    const totalCourses = enrollments.length;
    const completedCourses = enrollments.filter(
      (e) => e.status === EnrollmentStatus.COMPLETED,
    ).length;
    const inProgressCourses = enrollments.filter(
      (e) => e.status === EnrollmentStatus.IN_PROGRESS,
    ).length;
    const totalTimeSpent = enrollments.reduce(
      (sum, e) => sum + e.totalTimeSpentMinutes,
      0,
    );

    const avgProgress =
      enrollments.length > 0
        ? Math.round(
            enrollments.reduce((sum, e) => sum + e.progressPercentage, 0) /
              enrollments.length,
          )
        : 0;

    // Recent quiz results
    const recentQuizzes = await this.quizAttemptRepo.find({
      where: { userId },
      relations: ['quiz'],
      order: { submittedAt: 'DESC' },
      take: 5,
    });

    return {
      overview: {
        totalCourses,
        completedCourses,
        inProgressCourses,
        overallProgress: avgProgress,
        totalTimeSpentHours: Math.round(totalTimeSpent / 60),
        certificatesEarned: enrollments.filter((e) => e.certificateUrl).length,
      },
      enrolledCourses: enrollments.map((e) => ({
        enrollmentId: e.id,
        courseId: e.courseId,
        courseTitle: e.course?.title,
        courseThumbnail: e.course?.thumbnailUrl,
        progress: e.progressPercentage,
        status: e.status,
        lastAccessed: e.lastAccessedAt,
        averageQuizScore: e.averageQuizScore,
      })),
      recentQuizzes: recentQuizzes.map((q) => ({
        quizTitle: q.quiz?.title,
        score: q.percentage,
        passed: q.passed,
        date: q.submittedAt,
      })),
      streakData: await this.calculateLearningStreak(userId),
    };
  }

  // ── Course Analytics ───────────────────────────────

  async getCourseAnalytics(courseId: string) {
    const enrollments = await this.enrollmentRepo.find({
      where: { courseId },
      relations: ['user'],
    });

    const completed = enrollments.filter(
      (e) => e.status === EnrollmentStatus.COMPLETED,
    ).length;
    const dropped = enrollments.filter(
      (e) => e.status === EnrollmentStatus.DROPPED,
    ).length;

    // Progress distribution
    const progressBuckets = { '0-25': 0, '26-50': 0, '51-75': 0, '76-100': 0 };
    enrollments.forEach((e) => {
      if (e.progressPercentage <= 25) progressBuckets['0-25']++;
      else if (e.progressPercentage <= 50) progressBuckets['26-50']++;
      else if (e.progressPercentage <= 75) progressBuckets['51-75']++;
      else progressBuckets['76-100']++;
    });

    // Rating distribution
    const ratingDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    enrollments
      .filter((e) => e.rating)
      .forEach((e) => {
        ratingDist[e.rating]++;
      });

    return {
      totalEnrollments: enrollments.length,
      completedCount: completed,
      droppedCount: dropped,
      inProgressCount: enrollments.length - completed - dropped,
      completionRate:
        enrollments.length > 0
          ? Math.round((completed / enrollments.length) * 100)
          : 0,
      dropoutRate:
        enrollments.length > 0
          ? Math.round((dropped / enrollments.length) * 100)
          : 0,
      averageProgress:
        enrollments.length > 0
          ? Math.round(
              enrollments.reduce((sum, e) => sum + e.progressPercentage, 0) /
                enrollments.length,
            )
          : 0,
      averageTimeSpent:
        enrollments.length > 0
          ? Math.round(
              enrollments.reduce((sum, e) => sum + e.totalTimeSpentMinutes, 0) /
                enrollments.length,
            )
          : 0,
      progressDistribution: progressBuckets,
      ratingDistribution: ratingDist,
      students: enrollments.map((e) => ({
        userId: e.userId,
        name: e.user?.firstName
          ? `${e.user.firstName} ${e.user.lastName || ''}`
          : e.user?.username,
        progress: e.progressPercentage,
        status: e.status,
        quizScore: e.averageQuizScore,
        timeSpent: e.totalTimeSpentMinutes,
        lastAccessed: e.lastAccessedAt,
      })),
    };
  }

  // ── Private Helpers ────────────────────────────────

  private async getRecentEnrollments(tenantId: string, limit: number) {
    return this.enrollmentRepo
      .createQueryBuilder('e')
      .innerJoinAndSelect('e.user', 'user')
      .innerJoinAndSelect('e.course', 'course')
      .where('course.tenantId = :tenantId', { tenantId })
      .orderBy('e.enrolledAt', 'DESC')
      .take(limit)
      .getMany()
      .then((enrollments) =>
        enrollments.map((e) => ({
          studentName: e.user?.firstName
            ? `${e.user.firstName} ${e.user.lastName || ''}`
            : e.user?.username,
          courseName: e.course?.title,
          enrolledAt: e.enrolledAt,
          progress: e.progressPercentage,
        })),
      );
  }

  private async getTopCourses(tenantId: string, limit: number) {
    return this.courseRepo
      .createQueryBuilder('course')
      .where('course.tenantId = :tenantId', { tenantId })
      .andWhere('course.status = :status', { status: CourseStatus.PUBLISHED })
      .orderBy('course.totalEnrollments', 'DESC')
      .take(limit)
      .getMany()
      .then((courses) =>
        courses.map((c) => ({
          id: c.id,
          title: c.title,
          enrollments: c.totalEnrollments,
          rating: c.averageRating,
          thumbnail: c.thumbnailUrl,
        })),
      );
  }

  private async getEnrollmentTrend(tenantId: string, days: number) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const result = await this.enrollmentRepo
      .createQueryBuilder('e')
      .select("DATE(e.enrolledAt)", 'date')
      .addSelect('COUNT(*)', 'count')
      .innerJoin('e.course', 'course')
      .where('course.tenantId = :tenantId', { tenantId })
      .andWhere('e.enrolledAt >= :startDate', { startDate })
      .groupBy("DATE(e.enrolledAt)")
      .orderBy('date', 'ASC')
      .getRawMany();

    return result.map((r) => ({
      date: r.date,
      enrollments: parseInt(r.count, 10),
    }));
  }

  private async getRevenueStats(tenantId: string) {
    const result = await this.enrollmentRepo
      .createQueryBuilder('e')
      .select('SUM(e.paidAmount)', 'totalRevenue')
      .addSelect('COUNT(CASE WHEN e.paidAmount > 0 THEN 1 END)', 'paidEnrollments')
      .innerJoin('e.course', 'course')
      .where('course.tenantId = :tenantId', { tenantId })
      .getRawOne();

    // Monthly trend
    const monthlyRevenue = await this.enrollmentRepo
      .createQueryBuilder('e')
      .select("TO_CHAR(e.enrolledAt, 'YYYY-MM')", 'month')
      .addSelect('SUM(e.paidAmount)', 'revenue')
      .addSelect('COUNT(*)', 'enrollments')
      .innerJoin('e.course', 'course')
      .where('course.tenantId = :tenantId', { tenantId })
      .andWhere('e.paidAmount > 0')
      .groupBy("TO_CHAR(e.enrolledAt, 'YYYY-MM')")
      .orderBy('month', 'DESC')
      .take(12)
      .getRawMany();

    return {
      totalRevenue: parseFloat(result.totalRevenue) || 0,
      paidEnrollments: parseInt(result.paidEnrollments, 10) || 0,
      monthlyTrend: monthlyRevenue.map((r) => ({
        month: r.month,
        revenue: parseFloat(r.revenue) || 0,
        enrollments: parseInt(r.enrollments, 10),
      })),
    };
  }

  private async calculateLearningStreak(userId: string) {
    const events = await this.eventRepo.find({
      where: {
        userId,
        eventType: 'lesson_completed',
        createdAt: MoreThanOrEqual(
          new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        ),
      },
      order: { createdAt: 'DESC' },
    });

    const uniqueDays = new Set(
      events.map((e) => new Date(e.createdAt).toISOString().split('T')[0]),
    );

    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      if (uniqueDays.has(dateStr)) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }

    return {
      currentStreak: streak,
      totalActiveDays: uniqueDays.size,
      longestStreak: streak, // simplified
    };
  }
}
