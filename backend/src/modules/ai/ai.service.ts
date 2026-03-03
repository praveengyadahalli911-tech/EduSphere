import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, In } from 'typeorm';
import {
  User,
  Course,
  Enrollment,
  LearningPath,
  QuizAttempt,
  AnalyticsEvent,
  Lesson,
  CourseStatus,
  EnrollmentStatus,
} from '../../database/entities';

@Injectable()
export class AiService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Course) private readonly courseRepo: Repository<Course>,
    @InjectRepository(Enrollment) private readonly enrollmentRepo: Repository<Enrollment>,
    @InjectRepository(LearningPath) private readonly learningPathRepo: Repository<LearningPath>,
    @InjectRepository(QuizAttempt) private readonly quizAttemptRepo: Repository<QuizAttempt>,
    @InjectRepository(AnalyticsEvent) private readonly eventRepo: Repository<AnalyticsEvent>,
    @InjectRepository(Lesson) private readonly lessonRepo: Repository<Lesson>,
  ) {}

  // ── Personalized Course Recommendations ───────────

  async getRecommendations(userId: string, tenantId: string, limit = 10) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    // Get enrolled course IDs to exclude
    const enrollments = await this.enrollmentRepo.find({
      where: { userId },
      select: ['courseId'],
    });
    const enrolledCourseIds = enrollments.map((e) => e.courseId);

    // Get all published courses the student is NOT enrolled in
    const availableCourses = await this.courseRepo.find({
      where: {
        tenantId,
        status: CourseStatus.PUBLISHED,
        ...(enrolledCourseIds.length > 0 ? { id: Not(In(enrolledCourseIds)) } : {}),
      },
      relations: ['instructor'],
    });

    // Score each course based on relevance
    const scoredCourses = availableCourses.map((course) => {
      let score = 0;

      // Skill match scoring
      const userSkills = user.profile?.skills || [];
      const userInterests = user.profile?.interests || [];
      const courseTags = course.tags || [];
      const courseCategory = course.category?.toLowerCase() || '';

      // Match interests to course tags/category
      userInterests.forEach((interest) => {
        if (
          courseTags.some((t) => t.toLowerCase().includes(interest.toLowerCase())) ||
          courseCategory.includes(interest.toLowerCase())
        ) {
          score += 30;
        }
      });

      // Skill gap identification – recommend courses for skills user doesn't have
      courseTags.forEach((tag) => {
        if (!userSkills.some((s) => s.toLowerCase() === tag.toLowerCase())) {
          score += 10; // Course teaches something new
        }
      });

      // Popularity factor
      score += Math.min(course.totalEnrollments * 0.5, 20);

      // Rating factor
      score += Number(course.averageRating) * 5;

      // Featured boost
      if (course.isFeatured) score += 15;

      // Difficulty appropriateness (prefer courses matching skill level)
      const quizScoreAvg = this.estimateUserLevel(enrollments);
      if (quizScoreAvg < 50 && course.difficulty === 'beginner') score += 20;
      else if (quizScoreAvg >= 50 && quizScoreAvg < 80 && course.difficulty === 'intermediate')
        score += 20;
      else if (quizScoreAvg >= 80 && course.difficulty === 'advanced') score += 20;

      return { course, score, reasons: this.buildReasons(course, user) };
    });

    // Sort by score descending, take top N
    scoredCourses.sort((a, b) => b.score - a.score);
    const topRecommendations = scoredCourses.slice(0, limit);

    return {
      recommendations: topRecommendations.map((r) => ({
        courseId: r.course.id,
        title: r.course.title,
        description: r.course.shortDescription || r.course.description?.substring(0, 200),
        thumbnail: r.course.thumbnailUrl,
        category: r.course.category,
        difficulty: r.course.difficulty,
        instructor: r.course.instructor
          ? `${r.course.instructor.firstName || ''} ${r.course.instructor.lastName || ''}`
          : 'Unknown',
        rating: r.course.averageRating,
        enrollments: r.course.totalEnrollments,
        relevanceScore: Math.round(r.score),
        reasons: r.reasons,
      })),
      totalAvailable: availableCourses.length,
    };
  }

  // ── Personalized Learning Path Generation ─────────

  async generateLearningPath(userId: string, courseId: string) {
    const enrollment = await this.enrollmentRepo.findOne({
      where: { userId, courseId },
    });
    if (!enrollment) throw new NotFoundException('Enrollment not found');

    const lessons = await this.lessonRepo
      .createQueryBuilder('lesson')
      .innerJoin('lesson.module', 'module')
      .where('module.courseId = :courseId', { courseId })
      .orderBy('module.orderIndex', 'ASC')
      .addOrderBy('lesson.orderIndex', 'ASC')
      .getMany();

    // Get quiz performance to gauge learning speed
    const quizAttempts = await this.quizAttemptRepo.find({
      where: { userId },
      order: { submittedAt: 'DESC' },
      take: 10,
    });

    const avgScore =
      quizAttempts.length > 0
        ? quizAttempts.reduce((sum, a) => sum + Number(a.percentage), 0) / quizAttempts.length
        : 50;

    // Get events to detect learning style
    const events = await this.eventRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 100,
    });

    const learningStyle = this.detectLearningStyle(events);
    const studyPace = this.determinePace(avgScore, events);

    // Generate personalized order
    const personalizedContent = lessons.map((lesson, index) => {
      let estimatedTime = lesson.durationMinutes;

      // Adjust estimated time based on pace
      if (studyPace === 'slow') estimatedTime = Math.round(estimatedTime * 1.5);
      else if (studyPace === 'fast') estimatedTime = Math.round(estimatedTime * 0.75);

      return {
        lessonId: lesson.id,
        recommendedOrder: index + 1,
        reason: this.getLessonReason(lesson, learningStyle),
        difficulty: lesson.contentType === 'quiz' ? 'assessment' : 'content',
        estimatedTime,
        completed: enrollment.completedLessons?.includes(lesson.id) || false,
      };
    });

    // Calculate predictions
    const dropoutRisk = this.calculateDropoutRisk(enrollment, events, quizAttempts);
    const completionDays = this.estimateCompletionDays(personalizedContent, studyPace);

    const learningPath = this.learningPathRepo.create({
      userId,
      courseId,
      personalizedContent,
      skillAssessment: {
        currentSkills: [],
        targetSkills: [],
        gaps: [],
        overallProgress: enrollment.progressPercentage,
      },
      predictions: {
        completionProbability: 1 - dropoutRisk,
        estimatedCompletionDate: new Date(Date.now() + completionDays * 86400000),
        dropoutRisk,
        performanceScore: avgScore,
        learningStyle,
        studyPaceRecommendation: studyPace,
      },
    });

    // Upsert learning path
    const existing = await this.learningPathRepo.findOne({
      where: { userId, courseId },
    });
    if (existing) {
      Object.assign(existing, learningPath);
      return this.learningPathRepo.save(existing);
    }

    return this.learningPathRepo.save(learningPath);
  }

  // ── Student Risk Analysis ─────────────────────────

  async getStudentRiskAnalysis(tenantId: string) {
    const students = await this.userRepo.find({
      where: { tenantId, role: 'student' as any, isActive: true },
    });

    const riskAnalysis = await Promise.all(
      students.map(async (student) => {
        const enrollments = await this.enrollmentRepo.find({
          where: { userId: student.id },
        });

        const events = await this.eventRepo.find({
          where: { userId: student.id },
          order: { createdAt: 'DESC' },
          take: 30,
        });

        const quizAttempts = await this.quizAttemptRepo.find({
          where: { userId: student.id },
          order: { submittedAt: 'DESC' },
          take: 5,
        });

        const activeEnrollment = enrollments.find(
          (e) => e.status === EnrollmentStatus.IN_PROGRESS,
        );

        const riskScore = activeEnrollment
          ? this.calculateDropoutRisk(activeEnrollment, events, quizAttempts)
          : 0;

        return {
          userId: student.id,
          name: `${student.firstName || ''} ${student.lastName || ''}`.trim() || student.username,
          email: student.email,
          riskScore: Math.round(riskScore * 100),
          riskLevel: riskScore > 0.7 ? 'high' : riskScore > 0.4 ? 'medium' : 'low',
          lastActivity: events[0]?.createdAt || student.lastLoginAt,
          activeCourses: enrollments.filter((e) => e.status === EnrollmentStatus.IN_PROGRESS).length,
          avgQuizScore:
            quizAttempts.length > 0
              ? Math.round(
                  quizAttempts.reduce((s, a) => s + Number(a.percentage), 0) / quizAttempts.length,
                )
              : null,
          interventionSuggestions: this.suggestInterventions(riskScore, events, quizAttempts),
        };
      }),
    );

    // Sort by risk score descending (highest risk first)
    riskAnalysis.sort((a, b) => b.riskScore - a.riskScore);

    return {
      totalStudents: students.length,
      highRisk: riskAnalysis.filter((s) => s.riskLevel === 'high').length,
      mediumRisk: riskAnalysis.filter((s) => s.riskLevel === 'medium').length,
      lowRisk: riskAnalysis.filter((s) => s.riskLevel === 'low').length,
      students: riskAnalysis,
    };
  }

  // ── Skill Gap Analysis ────────────────────────────

  async getSkillGapAnalysis(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const enrollments = await this.enrollmentRepo.find({
      where: { userId },
      relations: ['course'],
    });

    const completedCourses = enrollments.filter(
      (e) => e.status === EnrollmentStatus.COMPLETED,
    );
    const inProgressCourses = enrollments.filter(
      (e) => e.status === EnrollmentStatus.IN_PROGRESS,
    );

    // Build skills profile from completed courses
    const acquiredSkills: Record<string, number> = {};
    completedCourses.forEach((e) => {
      e.course?.tags?.forEach((tag) => {
        acquiredSkills[tag] = Math.max(acquiredSkills[tag] || 0, e.averageQuizScore || 50);
      });
    });

    // Target skills from interests
    const targetSkills = user.profile?.interests || [];
    const gaps = targetSkills
      .filter((skill) => !acquiredSkills[skill.toLowerCase()])
      .map((skill) => ({
        skill,
        currentLevel: 0,
        targetLevel: 80,
        recommendedCourses: [], // Could be populated with course search
      }));

    return {
      userId,
      acquiredSkills: Object.entries(acquiredSkills).map(([skill, level]) => ({
        skill,
        level: Math.round(level),
      })),
      gapSkills: gaps,
      overallReadiness:
        targetSkills.length > 0
          ? Math.round(
              ((targetSkills.length - gaps.length) / targetSkills.length) * 100,
            )
          : 100,
      completedCourses: completedCourses.length,
      inProgressCourses: inProgressCourses.length,
    };
  }

  // ── Private Helpers ────────────────────────────────

  private estimateUserLevel(enrollments: Enrollment[]): number {
    if (enrollments.length === 0) return 0;
    const scored = enrollments.filter((e) => e.averageQuizScore);
    if (scored.length === 0) return 50;
    return scored.reduce((s, e) => s + Number(e.averageQuizScore), 0) / scored.length;
  }

  private buildReasons(course: Course, user: User): string[] {
    const reasons: string[] = [];
    const interests = user.profile?.interests || [];

    interests.forEach((interest) => {
      if (
        course.tags?.some((t) => t.toLowerCase().includes(interest.toLowerCase())) ||
        course.category?.toLowerCase().includes(interest.toLowerCase())
      ) {
        reasons.push(`Matches your interest in ${interest}`);
      }
    });

    if (course.isFeatured) reasons.push('Featured course');
    if (Number(course.averageRating) >= 4) reasons.push('Highly rated by students');
    if (course.totalEnrollments > 100) reasons.push('Popular among students');

    return reasons.length > 0 ? reasons : ['Recommended for your skill development'];
  }

  private detectLearningStyle(events: AnalyticsEvent[]): string {
    if (events.length === 0) return 'balanced';

    const videoEvents = events.filter(
      (e) => e.eventType === 'lesson_completed' && e.eventData?.contentType === 'video',
    ).length;
    const textEvents = events.filter(
      (e) => e.eventType === 'lesson_completed' && e.eventData?.contentType === 'text',
    ).length;
    const quizEvents = events.filter(
      (e) => e.eventType === 'quiz_completed',
    ).length;

    if (videoEvents > textEvents && videoEvents > quizEvents) return 'visual';
    if (textEvents > videoEvents && textEvents > quizEvents) return 'reading';
    if (quizEvents > videoEvents && quizEvents > textEvents) return 'practice';
    return 'balanced';
  }

  private determinePace(
    avgScore: number,
    events: AnalyticsEvent[],
  ): string {
    if (events.length < 5) return 'moderate';
    // Analyze time between events
    const recent = events.slice(0, 10);
    const daySpan =
      (new Date(recent[0]?.createdAt).getTime() -
        new Date(recent[recent.length - 1]?.createdAt).getTime()) /
      86400000;
    const eventsPerDay = recent.length / Math.max(daySpan, 1);

    if (eventsPerDay > 5 && avgScore > 70) return 'fast';
    if (eventsPerDay < 1 || avgScore < 50) return 'slow';
    return 'moderate';
  }

  private getLessonReason(lesson: any, style: string): string {
    if (style === 'visual' && lesson.contentType === 'video')
      return 'Prioritized: matches your visual learning preference';
    if (style === 'reading' && lesson.contentType === 'text')
      return 'Prioritized: matches your reading preference';
    if (style === 'practice' && lesson.contentType === 'quiz')
      return 'Prioritized: supports your practice-oriented approach';
    return 'Part of the recommended sequence';
  }

  private calculateDropoutRisk(
    enrollment: Enrollment,
    events: AnalyticsEvent[],
    quizAttempts: QuizAttempt[],
  ): number {
    let risk = 0;

    // Inactivity risk
    if (enrollment.lastAccessedAt) {
      const daysSinceAccess =
        (Date.now() - new Date(enrollment.lastAccessedAt).getTime()) / 86400000;
      if (daysSinceAccess > 14) risk += 0.4;
      else if (daysSinceAccess > 7) risk += 0.2;
      else if (daysSinceAccess > 3) risk += 0.1;
    } else {
      risk += 0.3;
    }

    // Low progress risk
    if (enrollment.progressPercentage < 10) risk += 0.2;
    else if (enrollment.progressPercentage < 25) risk += 0.1;

    // Low quiz scores
    const recentScores = quizAttempts.slice(0, 3);
    if (recentScores.length > 0) {
      const avg = recentScores.reduce((s, a) => s + Number(a.percentage), 0) / recentScores.length;
      if (avg < 40) risk += 0.3;
      else if (avg < 60) risk += 0.1;
    }

    // Low activity frequency
    if (events.length < 3) risk += 0.1;

    return Math.min(risk, 1);
  }

  private estimateCompletionDays(
    content: any[],
    pace: string,
  ): number {
    const totalMinutes = content
      .filter((c) => !c.completed)
      .reduce((sum, c) => sum + c.estimatedTime, 0);

    const minutesPerDay = pace === 'fast' ? 90 : pace === 'slow' ? 30 : 60;
    return Math.ceil(totalMinutes / minutesPerDay);
  }

  private suggestInterventions(
    riskScore: number,
    events: AnalyticsEvent[],
    quizAttempts: QuizAttempt[],
  ): string[] {
    const suggestions: string[] = [];

    if (riskScore > 0.7) {
      suggestions.push('Schedule a one-on-one meeting with the student');
      suggestions.push('Send personalized encouragement message');
    }

    if (events.length < 3) {
      suggestions.push('Send reminder to engage with course content');
    }

    const recentScores = quizAttempts.slice(0, 3);
    if (recentScores.length > 0) {
      const avg = recentScores.reduce((s, a) => s + Number(a.percentage), 0) / recentScores.length;
      if (avg < 50) {
        suggestions.push('Recommend additional study materials');
        suggestions.push('Suggest tutoring or peer support');
      }
    }

    if (suggestions.length === 0) {
      suggestions.push('Student is on track — no intervention needed');
    }

    return suggestions;
  }
}
