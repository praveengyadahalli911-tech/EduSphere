import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Quiz, QuizAttempt, Enrollment, Assignment, AssignmentSubmission } from '../../database/entities';
import { CreateQuizDto } from './dto/create-quiz.dto';
import { SubmitQuizDto } from './dto/submit-quiz.dto';
import { CreateAssignmentDto } from './dto/create-assignment.dto';
import { SubmitAssignmentDto } from './dto/submit-assignment.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class AssessmentsService {
  constructor(
    @InjectRepository(Quiz)
    private readonly quizRepository: Repository<Quiz>,
    @InjectRepository(QuizAttempt)
    private readonly quizAttemptRepository: Repository<QuizAttempt>,
    @InjectRepository(Enrollment)
    private readonly enrollmentRepository: Repository<Enrollment>,
    @InjectRepository(Assignment)
    private readonly assignmentRepository: Repository<Assignment>,
    @InjectRepository(AssignmentSubmission)
    private readonly submissionRepository: Repository<AssignmentSubmission>,
  ) {}

  // ── Quiz CRUD ──────────────────────────────────────

  async createQuiz(dto: CreateQuizDto, courseId: string): Promise<Quiz> {
    // Add IDs to questions and options
    const questions = dto.questions.map((q) => ({
      ...q,
      id: uuidv4(),
      options: q.options?.map((o) => ({ ...o, id: uuidv4() })),
    }));

    const totalPoints = questions.reduce((sum, q) => sum + q.points, 0);

    const quiz = this.quizRepository.create({
      ...dto,
      courseId,
      questions,
      totalPoints,
      totalQuestions: questions.length,
    });

    return this.quizRepository.save(quiz);
  }

  async getQuizzesByCourse(courseId: string): Promise<Quiz[]> {
    return this.quizRepository.find({
      where: { courseId },
      order: { orderIndex: 'ASC' },
    });
  }

  async getQuizById(quizId: string, hideAnswers = true): Promise<Quiz> {
    const quiz = await this.quizRepository.findOne({ where: { id: quizId } });
    if (!quiz) throw new NotFoundException('Quiz not found');

    if (hideAnswers) {
      quiz.questions = quiz.questions.map((q) => ({
        ...q,
        options: q.options?.map((o) => ({ ...o, isCorrect: undefined as any })),
        correctAnswer: undefined,
        explanation: undefined,
      }));
    }
    return quiz;
  }

  async updateQuiz(quizId: string, dto: Partial<CreateQuizDto>): Promise<Quiz> {
    const quiz = await this.quizRepository.findOne({ where: { id: quizId } });
    if (!quiz) throw new NotFoundException('Quiz not found');

    if (dto.questions) {
      dto.questions = dto.questions.map((q) => ({
        ...q,
        id: q.id || uuidv4(),
        options: q.options?.map((o) => ({ ...o, id: o.id || uuidv4() })),
      }));
      (dto as any).totalPoints = dto.questions.reduce((sum, q) => sum + q.points, 0);
      (dto as any).totalQuestions = dto.questions.length;
    }

    Object.assign(quiz, dto);
    return this.quizRepository.save(quiz);
  }

  async deleteQuiz(quizId: string): Promise<void> {
    const result = await this.quizRepository.delete(quizId);
    if (result.affected === 0) throw new NotFoundException('Quiz not found');
  }

  // ── Quiz Submission & Auto-Grading ─────────────────

  async submitQuiz(quizId: string, userId: string, dto: SubmitQuizDto) {
    const quiz = await this.quizRepository.findOne({ where: { id: quizId } });
    if (!quiz) throw new NotFoundException('Quiz not found');

    // Check max attempts
    if (quiz.maxAttempts > 0) {
      const attemptCount = await this.quizAttemptRepository.count({
        where: { quizId, userId },
      });
      if (attemptCount >= quiz.maxAttempts) {
        throw new BadRequestException(`Maximum attempts (${quiz.maxAttempts}) reached`);
      }
    }

    // Auto-grade MCQ, true/false, fill_blank
    let score = 0;
    const gradedAnswers = dto.answers.map((answer) => {
      const question = quiz.questions.find((q) => q.id === answer.questionId);
      if (!question) return { ...answer, isCorrect: false, pointsEarned: 0 };

      let isCorrect = false;

      switch (question.type) {
        case 'mcq':
        case 'true_false':
          const correctOption = question.options?.find((o) => o.isCorrect);
          isCorrect = correctOption?.id === answer.selectedOptionId;
          break;
        case 'fill_blank':
          isCorrect =
            question.correctAnswer?.toLowerCase().trim() ===
            answer.textAnswer?.toLowerCase().trim();
          break;
        case 'essay':
          // Essay questions need manual grading - mark as pending
          isCorrect = false;
          break;
      }

      const pointsEarned = isCorrect ? question.points : 0;
      score += pointsEarned;

      return {
        questionId: answer.questionId,
        selectedOptionId: answer.selectedOptionId,
        textAnswer: answer.textAnswer,
        isCorrect,
        pointsEarned,
      };
    });

    const percentage = quiz.totalPoints > 0 ? (score / quiz.totalPoints) * 100 : 0;
    const passed = percentage >= Number(quiz.passingScore);

    const attemptNumber =
      (await this.quizAttemptRepository.count({ where: { quizId, userId } })) + 1;

    const attempt = this.quizAttemptRepository.create({
      quizId,
      userId,
      answers: gradedAnswers,
      score,
      totalPoints: quiz.totalPoints,
      percentage,
      passed,
      attemptNumber,
      timeSpentSeconds: dto.timeSpentSeconds || 0,
      startedAt: dto.startedAt ? new Date(dto.startedAt) : new Date(),
      status: 'completed',
      feedback: {
        overall: passed ? 'Congratulations! You passed!' : 'Keep practicing. You can do better!',
        strengths: this.identifyStrengths(gradedAnswers, quiz.questions),
        weaknesses: this.identifyWeaknesses(gradedAnswers, quiz.questions),
        recommendations: this.generateRecommendations(gradedAnswers, quiz.questions),
      },
    });

    const savedAttempt = await this.quizAttemptRepository.save(attempt);

    // Update enrollment average quiz score
    await this.updateEnrollmentQuizScore(userId, quiz.courseId);

    return {
      attemptId: savedAttempt.id,
      score,
      totalPoints: quiz.totalPoints,
      percentage: Math.round(percentage * 100) / 100,
      passed,
      attemptNumber,
      feedback: savedAttempt.feedback,
      correctAnswers: quiz.showCorrectAnswers ? quiz.questions : undefined,
    };
  }

  async getQuizAttempts(quizId: string, userId: string): Promise<QuizAttempt[]> {
    return this.quizAttemptRepository.find({
      where: { quizId, userId },
      order: { submittedAt: 'DESC' },
    });
  }

  async getQuizAnalytics(quizId: string) {
    const attempts = await this.quizAttemptRepository.find({
      where: { quizId },
      relations: ['user'],
    });

    if (attempts.length === 0) return { totalAttempts: 0 };

    const scores = attempts.map((a) => Number(a.percentage));
    const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    const passCount = attempts.filter((a) => a.passed).length;

    // Per-question analytics
    const quiz = await this.quizRepository.findOne({ where: { id: quizId } });
    const questionStats = quiz!.questions.map((q) => {
      const questionAttempts = attempts.map((a) => a.answers.find((ans) => ans.questionId === q.id));
      const correctCount = questionAttempts.filter((a) => a?.isCorrect).length;

      return {
        questionId: q.id,
        question: q.question.substring(0, 100),
        totalAttempts: questionAttempts.length,
        correctCount,
        incorrectCount: questionAttempts.length - correctCount,
        correctRate: Math.round((correctCount / questionAttempts.length) * 100),
      };
    });

    return {
      totalAttempts: attempts.length,
      uniqueStudents: new Set(attempts.map((a) => a.userId)).size,
      averageScore: Math.round(avgScore * 100) / 100,
      highestScore: Math.max(...scores),
      lowestScore: Math.min(...scores),
      passRate: Math.round((passCount / attempts.length) * 100),
      averageTimeSpent: Math.round(
        attempts.reduce((sum, a) => sum + a.timeSpentSeconds, 0) / attempts.length,
      ),
      questionStats,
    };
  }

  // ── Assignment CRUD ────────────────────────────────

  async createAssignment(dto: CreateAssignmentDto, courseId: string): Promise<Assignment> {
    const assignment = this.assignmentRepository.create({
      ...dto,
      courseId,
    });
    return this.assignmentRepository.save(assignment) as Promise<Assignment>;
  }

  async getAssignmentsByCourse(courseId: string): Promise<Assignment[]> {
    return this.assignmentRepository.find({
      where: { courseId },
      order: { dueDate: 'ASC' },
    });
  }

  async getAssignmentById(assignmentId: string): Promise<Assignment> {
    const assignment = await this.assignmentRepository.findOne({
      where: { id: assignmentId },
      relations: ['submissions'],
    });
    if (!assignment) throw new NotFoundException('Assignment not found');
    return assignment;
  }

  async submitAssignment(
    assignmentId: string,
    userId: string,
    dto: SubmitAssignmentDto,
  ): Promise<AssignmentSubmission> {
    const assignment = await this.assignmentRepository.findOne({
      where: { id: assignmentId },
    });
    if (!assignment) throw new NotFoundException('Assignment not found');

    // Check due date
    if (assignment.dueDate && new Date() > new Date(assignment.dueDate)) {
      if (!assignment.allowLateSubmission) {
        throw new BadRequestException('Assignment submission deadline has passed');
      }
    }

    // Check existing submission
    const existing = await this.submissionRepository.findOne({
      where: { assignmentId, userId },
    });

    if (existing && assignment.maxSubmissions <= 1) {
      throw new BadRequestException('Resubmission is not allowed for this assignment');
    }

    const submission = this.submissionRepository.create({
      assignmentId,
      userId,
      content: dto.content,
      files: dto.attachments as any,
      status: 'submitted',
      isLate: assignment.dueDate ? new Date() > new Date(assignment.dueDate) : false,
    });

    return this.submissionRepository.save(submission) as Promise<AssignmentSubmission>;
  }

  async gradeAssignment(
    submissionId: string,
    graderId: string,
    score: number,
    feedback: string,
  ): Promise<AssignmentSubmission> {
    const submission = await this.submissionRepository.findOne({
      where: { id: submissionId },
    });
    if (!submission) throw new NotFoundException('Submission not found');

    submission.score = score;
    submission.feedbackText = feedback;
    submission.gradedBy = graderId;
    submission.gradedAt = new Date();
    submission.status = 'graded';

    return this.submissionRepository.save(submission) as Promise<AssignmentSubmission>;
  }

  // ── Private Helpers ────────────────────────────────

  private identifyStrengths(answers: any[], questions: any[]): string[] {
    return (answers
      .filter((a) => a.isCorrect)
      .map((a) => {
        const q = questions.find((q) => q.id === a.questionId);
        return q?.difficulty === 'hard' ? `Strong in: ${q.question.substring(0, 50)}` : null;
      })
      .filter(Boolean) as string[])
      .slice(0, 3);
  }

  private identifyWeaknesses(answers: any[], questions: any[]): string[] {
    return (answers
      .filter((a) => !a.isCorrect)
      .map((a) => {
        const q = questions.find((q) => q.id === a.questionId);
        return q ? `Needs improvement: ${q.question.substring(0, 50)}` : null;
      })
      .filter(Boolean) as string[])
      .slice(0, 3);
  }

  private generateRecommendations(answers: any[], questions: any[]): string[] {
    const incorrectTopics = answers
      .filter((a) => !a.isCorrect)
      .map((a) => questions.find((q) => q.id === a.questionId))
      .filter(Boolean);

    if (incorrectTopics.length === 0) return ['Excellent work! Keep it up!'];
    return [
      'Review the topics where you answered incorrectly',
      'Practice with similar questions to improve',
      `Focus on ${incorrectTopics.length} area(s) that need attention`,
    ];
  }

  private async updateEnrollmentQuizScore(userId: string, courseId: string) {
    const attempts = await this.quizAttemptRepository
      .createQueryBuilder('attempt')
      .innerJoin('attempt.quiz', 'quiz')
      .where('attempt.userId = :userId', { userId })
      .andWhere('quiz.courseId = :courseId', { courseId })
      .getMany();

    if (attempts.length === 0) return;

    const avgScore =
      attempts.reduce((sum, a) => sum + Number(a.percentage), 0) / attempts.length;

    await this.enrollmentRepository.update(
      { userId, courseId },
      { averageQuizScore: Math.round(avgScore * 100) / 100 },
    );
  }
}
