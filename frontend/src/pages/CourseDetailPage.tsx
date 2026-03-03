import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import api from '../lib/api';
import toast from 'react-hot-toast';
import type { Course, CourseModule } from '../types';
import {
  BookOpen,
  Clock,
  Star,
  Users as UsersIcon,
  Play,
  FileText,
  CheckCircle2,
  Loader2,
  ChevronDown,
  ChevronUp,
  Award,
} from 'lucide-react';
import { cn, getDifficultyColor, formatDuration, formatCurrency } from '../lib/utils';

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [enrollment, setEnrollment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [expandedModule, setExpandedModule] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      api.get(`/courses/${id}`),
      api.get(`/courses/${id}/modules`).catch(() => ({ data: [] })),
      api.get(`/courses/${id}/enrollment`).catch(() => ({ data: null })),
    ])
      .then(([courseRes, modulesRes, enrollmentRes]) => {
        setCourse(courseRes.data);
        setModules(modulesRes.data || []);
        setEnrollment(enrollmentRes.data);
        if (modulesRes.data?.length) setExpandedModule(modulesRes.data[0].id);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleEnroll = async () => {
    if (!id) return;
    setEnrolling(true);
    try {
      const { data } = await api.post(`/courses/${id}/enroll`);
      setEnrollment(data);
      toast.success('Enrolled successfully!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Enrollment failed');
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="card py-16 text-center">
        <BookOpen className="mx-auto mb-4 h-12 w-12 text-gray-300" />
        <p className="text-lg font-medium text-gray-500">Course not found</p>
        <Link to="/courses" className="btn-primary mt-4 inline-flex text-sm">
          Back to Courses
        </Link>
      </div>
    );
  }

  const totalLessons = modules.reduce((s, m) => s + (m.lessons?.length || 0), 0);
  const totalDuration = modules.reduce(
    (s, m) => s + (m.lessons || []).reduce((ls, l) => ls + (l.duration || 0), 0),
    0,
  );

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="card overflow-hidden p-0">
        <div className="relative bg-gradient-to-r from-primary-700 to-accent-700 px-6 py-10 lg:px-10 lg:py-14">
          <div className="max-w-3xl">
            <div className="mb-3 flex items-center gap-2">
              <span className={cn('badge', getDifficultyColor(course.difficulty))}>
                {course.difficulty}
              </span>
              <span className="badge bg-white/20 text-white">{course.category}</span>
            </div>
            <h1 className="mb-3 text-2xl font-extrabold text-white lg:text-3xl">
              {course.title}
            </h1>
            <p className="mb-6 max-w-2xl text-sm text-white/80 lg:text-base">
              {course.shortDescription || course.description}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-sm text-white/70">
              <span className="flex items-center gap-1">
                <UsersIcon className="h-4 w-4" />
                {course.totalEnrollments || 0} enrolled
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {formatDuration(totalDuration)}
              </span>
              <span className="flex items-center gap-1">
                <BookOpen className="h-4 w-4" />
                {totalLessons} lessons
              </span>
              {course.averageRating > 0 && (
                <span className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {course.averageRating.toFixed(1)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action bar */}
        <div className="flex items-center justify-between border-t border-gray-200 bg-white px-6 py-4 lg:px-10">
          {enrollment ? (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="h-2 w-32 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full rounded-full bg-primary-600"
                    style={{ width: `${enrollment.progress || 0}%` }}
                  />
                </div>
                <span className="text-sm font-semibold text-gray-600">
                  {enrollment.progress || 0}%
                </span>
              </div>
              {enrollment.status === 'completed' && (
                <span className="badge bg-green-100 text-green-700 flex items-center gap-1">
                  <Award className="h-3 w-3" /> Completed
                </span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-xl font-bold text-gray-900">
                {course.price > 0 ? formatCurrency(course.price) : 'Free'}
              </span>
            </div>
          )}

          {!enrollment && user?.role === 'student' && (
            <button onClick={handleEnroll} disabled={enrolling} className="btn-primary">
              {enrolling ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {enrolling ? 'Enrolling...' : 'Enroll Now'}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Curriculum */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Curriculum</h2>
          {modules.length === 0 ? (
            <div className="card py-8 text-center text-sm text-gray-400">
              No modules available yet
            </div>
          ) : (
            modules.map((mod) => (
              <div key={mod.id} className="card overflow-hidden p-0">
                <button
                  onClick={() =>
                    setExpandedModule(expandedModule === mod.id ? null : mod.id)
                  }
                  className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-gray-50"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{mod.title}</p>
                    <p className="text-xs text-gray-400">
                      {mod.lessons?.length || 0} lessons
                    </p>
                  </div>
                  {expandedModule === mod.id ? (
                    <ChevronUp className="h-4 w-4 text-gray-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-gray-400" />
                  )}
                </button>
                {expandedModule === mod.id && (
                  <div className="border-t border-gray-100">
                    {(mod.lessons || []).map((lesson) => {
                      const isCompleted = enrollment?.completedLessons?.includes(lesson.id);
                      return (
                        <div
                          key={lesson.id}
                          className="flex items-center gap-3 border-b border-gray-50 px-5 py-3 last:border-0"
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-green-500" />
                          ) : lesson.contentType === 'video' ? (
                            <Play className="h-4 w-4 flex-shrink-0 text-gray-400" />
                          ) : (
                            <FileText className="h-4 w-4 flex-shrink-0 text-gray-400" />
                          )}
                          <span
                            className={cn(
                              'flex-1 text-sm',
                              isCompleted ? 'text-gray-400 line-through' : 'text-gray-700',
                            )}
                          >
                            {lesson.title}
                          </span>
                          <span className="text-xs text-gray-400">
                            {formatDuration(lesson.duration)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Learning Objectives */}
          <div className="card">
            <h3 className="mb-3 text-sm font-semibold text-gray-700">What you'll learn</h3>
            <ul className="space-y-2">
              {(course.learningObjectives || []).map((obj, i) => (
                <li key={i} className="flex gap-2 text-sm text-gray-600">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-500" />
                  {obj}
                </li>
              ))}
            </ul>
          </div>

          {/* Tags */}
          {course.tags?.length > 0 && (
            <div className="card">
              <h3 className="mb-3 text-sm font-semibold text-gray-700">Tags</h3>
              <div className="flex flex-wrap gap-2">
                {course.tags.map((tag) => (
                  <span key={tag} className="badge bg-gray-100 text-gray-600">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Instructor */}
          {course.instructor && (
            <div className="card">
              <h3 className="mb-3 text-sm font-semibold text-gray-700">Instructor</h3>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
                  {course.instructor.firstName[0]}
                  {course.instructor.lastName[0]}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    {course.instructor.firstName} {course.instructor.lastName}
                  </p>
                  <p className="text-xs text-gray-400">{course.instructor.email}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
