import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import type { Enrollment } from '../types';
import { BookOpen, Award, Clock, ArrowRight } from 'lucide-react';
import { cn, getStatusColor } from '../lib/utils';

export default function MyLearningPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    api
      .get('/analytics/student/dashboard')
      .then((res) => setEnrollments(res.data.enrolledCourses || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    filter === 'all'
      ? enrollments
      : enrollments.filter((e) => e.status === filter);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Learning</h1>
        <p className="text-sm text-gray-500">Track your progress across all enrolled courses</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {['all', 'active', 'completed', 'dropped'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'rounded-lg px-4 py-2 text-sm font-medium transition-all capitalize',
              filter === f
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50',
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card flex flex-col items-center py-16">
          <BookOpen className="mb-4 h-12 w-12 text-gray-300" />
          <p className="text-lg font-medium text-gray-500">No courses here</p>
          <Link to="/courses" className="btn-primary mt-4 text-sm">
            Browse Courses
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((enrollment: any) => (
            <Link
              key={enrollment.id}
              to={`/courses/${enrollment.courseId}`}
              className="card flex items-center gap-6 p-5 transition-all hover:shadow-md group"
            >
              {/* Course thumbnail placeholder */}
              <div className="hidden sm:flex h-20 w-32 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-accent-600">
                <BookOpen className="h-8 w-8 text-white/50" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={cn('badge', getStatusColor(enrollment.status))}>
                    {enrollment.status}
                  </span>
                  {enrollment.certificateUrl && (
                    <span className="badge bg-amber-100 text-amber-700 flex items-center gap-1">
                      <Award className="h-3 w-3" /> Certificate
                    </span>
                  )}
                </div>
                <h3 className="text-base font-semibold text-gray-900 group-hover:text-primary-600 truncate">
                  {enrollment.courseTitle || 'Course'}
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  {enrollment.completedLessons?.length || 0} lessons •{' '}
                  {enrollment.completedModules?.length || 0} modules completed
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-lg font-bold text-gray-900">{enrollment.progress || 0}%</p>
                  <p className="text-xs text-gray-400">Progress</p>
                </div>
                <div className="h-16 w-16 relative">
                  <svg className="h-16 w-16 -rotate-90" viewBox="0 0 36 36">
                    <path
                      d="M18 2.0845a 15.9155 15.9155 0 0 1 0 31.831a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#e5e7eb"
                      strokeWidth="3"
                    />
                    <path
                      d="M18 2.0845a 15.9155 15.9155 0 0 1 0 31.831a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#4F46E5"
                      strokeWidth="3"
                      strokeDasharray={`${enrollment.progress || 0}, 100`}
                    />
                  </svg>
                </div>
                <ArrowRight className="h-5 w-5 text-gray-300 group-hover:text-primary-500 transition-colors" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
