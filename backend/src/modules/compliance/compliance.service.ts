import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Tenant, Course, Enrollment, User, Certificate, EnrollmentStatus } from '../../database/entities';

@Injectable()
export class ComplianceService {
  constructor(
    @InjectRepository(Tenant)
    private tenantsRepo: Repository<Tenant>,
    @InjectRepository(Course)
    private coursesRepo: Repository<Course>,
    @InjectRepository(Enrollment)
    private enrollmentsRepo: Repository<Enrollment>,
    @InjectRepository(User)
    private usersRepo: Repository<User>,
    @InjectRepository(Certificate)
    private certificatesRepo: Repository<Certificate>,
  ) {}

  // ─── Accreditation Standards ────────────────────────────────
  async getComplianceOverview(tenantId: string) {
    const tenant = await this.tenantsRepo.findOne({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');

    const totalCourses = await this.coursesRepo.count({ where: { tenantId } });
    const publishedCourses = await this.coursesRepo.count({
      where: { tenantId, status: 'published' as any },
    });

    const coursesWithCompliance = await this.coursesRepo
      .createQueryBuilder('course')
      .where('course.tenantId = :tenantId', { tenantId })
      .andWhere("course.complianceData IS NOT NULL AND course.complianceData != '{}'::jsonb")
      .getCount();

    const totalEnrollments = await this.enrollmentsRepo.count({
      where: { tenantId } as any,
    });

    const completedEnrollments = await this.enrollmentsRepo.count({
      where: { status: 'completed' as any },
    });

    const totalCertificates = await this.certificatesRepo.count();

    return {
      tenant: {
        id: tenant.id,
        name: tenant.name,
        complianceSettings: tenant.complianceSettings || {},
      },
      metrics: {
        totalCourses,
        publishedCourses,
        coursesWithComplianceData: coursesWithCompliance,
        complianceCoverage: totalCourses > 0
          ? Math.round((coursesWithCompliance / totalCourses) * 100)
          : 0,
        totalEnrollments,
        completedEnrollments,
        completionRate: totalEnrollments > 0
          ? Math.round((completedEnrollments / totalEnrollments) * 100)
          : 0,
        totalCertificatesIssued: totalCertificates,
      },
      standards: tenant.complianceSettings?.standards || [],
    };
  }

  // ─── Audit Trail ────────────────────────────────────────────
  async getAuditTrail(
    tenantId: string,
    filters: { startDate?: string; endDate?: string; page?: number; limit?: number },
  ) {
    const page = filters.page || 1;
    const limit = filters.limit || 50;

    const qb = this.enrollmentsRepo
      .createQueryBuilder('enrollment')
      .leftJoinAndSelect('enrollment.user', 'user')
      .leftJoinAndSelect('enrollment.course', 'course')
      .where('course.tenantId = :tenantId', { tenantId });

    if (filters.startDate && filters.endDate) {
      qb.andWhere('enrollment.createdAt BETWEEN :start AND :end', {
        start: new Date(filters.startDate),
        end: new Date(filters.endDate),
      });
    }

    qb.orderBy('enrollment.updatedAt', 'DESC');
    qb.skip((page - 1) * limit).take(limit);

    const [records, total] = await qb.getManyAndCount();

    const auditEntries = records.map((enrollment) => ({
      id: enrollment.id,
      action: enrollment.status === 'completed' ? 'COURSE_COMPLETED' : 'ENROLLMENT_UPDATE',
      userId: enrollment.user?.id,
      userName: enrollment.user
        ? `${enrollment.user.firstName} ${enrollment.user.lastName}`
        : 'Unknown',
      courseId: enrollment.course?.id,
      courseName: enrollment.course?.title || 'Unknown',
      status: enrollment.status,
      progress: enrollment.progressPercentage,
      timestamp: enrollment.updatedAt,
      details: {
        completedLessons: enrollment.completedLessons?.length || 0,
        completedModules: enrollment.completedModules?.length || 0,
        certificateUrl: enrollment.certificateUrl,
      },
    }));

    return { data: auditEntries, total, page, limit };
  }

  // ─── Course Compliance Report ───────────────────────────────
  async getCourseComplianceReport(tenantId: string) {
    const courses = await this.coursesRepo.find({
      where: { tenantId },
      relations: ['instructor'],
      order: { createdAt: 'DESC' },
    });

    return courses.map((course) => ({
      id: course.id,
      title: course.title,
      status: course.status,
      instructor: course.instructor
        ? `${course.instructor.firstName} ${course.instructor.lastName}`
        : 'Unassigned',
      complianceData: course.complianceData || {},
      hasComplianceData: !!course.complianceData && Object.keys(course.complianceData).length > 0,
      learningObjectives: course.learningObjectives || [],
      hasLearningObjectives: (course.learningObjectives || []).length > 0,
      createdAt: course.createdAt,
      updatedAt: course.updatedAt,
      completionCriteria: course.metadata?.completionCriteria || {},
    }));
  }

  // ─── Student Progress Compliance ───────────────────────────
  async getStudentComplianceReport(tenantId: string, filters?: { courseId?: string }) {
    const qb = this.enrollmentsRepo
      .createQueryBuilder('enrollment')
      .leftJoinAndSelect('enrollment.user', 'user')
      .leftJoinAndSelect('enrollment.course', 'course')
      .where('course.tenantId = :tenantId', { tenantId });

    if (filters?.courseId) {
      qb.andWhere('enrollment.courseId = :courseId', { courseId: filters.courseId });
    }

    const enrollments = await qb.getMany();

    const studentMap = new Map<string, any>();

    enrollments.forEach((enrollment) => {
      const userId = enrollment.user?.id;
      if (!userId) return;

      if (!studentMap.has(userId)) {
        studentMap.set(userId, {
          userId,
          name: `${enrollment.user.firstName} ${enrollment.user.lastName}`,
          email: enrollment.user.email,
          enrolledCourses: 0,
          completedCourses: 0,
          inProgressCourses: 0,
          averageProgress: 0,
          totalProgress: 0,
          certificates: [],
        });
      }

      const student = studentMap.get(userId);
      student.enrolledCourses++;
      student.totalProgress += enrollment.progressPercentage;

      if (enrollment.status === EnrollmentStatus.COMPLETED) {
        student.completedCourses++;
        if (enrollment.certificateUrl) {
          student.certificates.push({
            courseId: enrollment.course?.id,
            courseName: enrollment.course?.title,
            certificateUrl: enrollment.certificateUrl,
            completedAt: enrollment.completedAt,
          });
        }
      } else if (enrollment.status === EnrollmentStatus.IN_PROGRESS) {
        student.inProgressCourses++;
      }
    });

    const students = Array.from(studentMap.values()).map((s) => ({
      ...s,
      averageProgress: s.enrolledCourses > 0
        ? Math.round(s.totalProgress / s.enrolledCourses)
        : 0,
      complianceStatus: s.completedCourses === s.enrolledCourses && s.enrolledCourses > 0
        ? 'compliant'
        : 'in_progress',
    }));

    return {
      totalStudents: students.length,
      compliantStudents: students.filter((s) => s.complianceStatus === 'compliant').length,
      inProgressStudents: students.filter((s) => s.complianceStatus === 'in_progress').length,
      students,
    };
  }

  // ─── Update Compliance Settings ────────────────────────────
  async updateComplianceSettings(
    tenantId: string,
    settings: Record<string, any>,
  ) {
    const tenant = await this.tenantsRepo.findOne({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');

    tenant.complianceSettings = {
      ...tenant.complianceSettings,
      ...settings,
    } as any;

    return this.tenantsRepo.save(tenant);
  }

  // ─── Certificate Verification ──────────────────────────────
  async verifyCertificate(certificateId: string) {
    const certificate = await this.certificatesRepo.findOne({
      where: { id: certificateId },
    });

    if (!certificate) {
      return { valid: false, message: 'Certificate not found' };
    }

    return {
      valid: true,
      certificate: {
        id: certificate.id,
        studentName: certificate.studentName,
        courseName: certificate.courseName,
        issuedAt: certificate.issuedAt,
        certificateNumber: certificate.certificateNumber,
        verificationUrl: certificate.verificationUrl,
      },
    };
  }

  // ─── Data Export for Regulatory Bodies ──────────────────────
  async exportComplianceData(tenantId: string) {
    const [overview, courseReport, studentReport] = await Promise.all([
      this.getComplianceOverview(tenantId),
      this.getCourseComplianceReport(tenantId),
      this.getStudentComplianceReport(tenantId),
    ]);

    return {
      exportDate: new Date().toISOString(),
      tenantId,
      tenantName: overview.tenant.name,
      overview: overview.metrics,
      standards: overview.standards,
      courses: courseReport,
      students: studentReport,
    };
  }
}
