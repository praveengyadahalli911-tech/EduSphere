export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'instructor' | 'student' | 'staff';
  avatar?: string;
  isActive: boolean;
  profile?: Record<string, any>;
  preferences?: Record<string, any>;
  tenantId: string;
  createdAt: string;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  shortDescription?: string;
  thumbnail?: string;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  status: 'draft' | 'published' | 'archived' | 'under_review';
  price: number;
  tags: string[];
  learningObjectives: string[];
  instructor?: User;
  instructorId: string;
  tenantId: string;
  totalEnrollments: number;
  averageRating: number;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface CourseModule {
  id: string;
  title: string;
  description?: string;
  orderIndex: number;
  isPublished: boolean;
  lessons: Lesson[];
}

export interface Lesson {
  id: string;
  title: string;
  contentType: string;
  content?: string;
  videoUrl?: string;
  duration: number;
  orderIndex: number;
  isPublished: boolean;
  attachments?: any[];
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  status: 'active' | 'completed' | 'dropped' | 'suspended';
  progress: number;
  completedLessons: string[];
  completedModules: string[];
  enrolledAt: string;
  completedAt?: string;
  certificateUrl?: string;
  course?: Course;
}

export interface Quiz {
  id: string;
  title: string;
  description?: string;
  courseId: string;
  timeLimit?: number;
  maxAttempts: number;
  passingScore: number;
  questions: QuizQuestion[];
}

export interface QuizQuestion {
  id: string;
  type: 'mcq' | 'true_false' | 'fill_blank' | 'essay' | 'matching';
  question: string;
  options?: { text: string; isCorrect: boolean }[];
  points: number;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface DashboardStats {
  totalUsers: number;
  totalCourses: number;
  totalEnrollments: number;
  totalRevenue: number;
  activeUsers: number;
  completionRate: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: User;
}
