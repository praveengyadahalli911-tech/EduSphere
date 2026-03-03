import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import api from '../lib/api';
import {
  Users,
  BookOpen,
  GraduationCap,
  DollarSign,
  TrendingUp,
  Award,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const COLORS = ['#4F46E5', '#7C3AED', '#EC4899', '#F59E0B', '#10B981'];

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const endpoint =
      user?.role === 'admin'
        ? '/analytics/admin/dashboard'
        : user?.role === 'instructor'
          ? '/analytics/instructor/dashboard'
          : '/analytics/student/dashboard';

    api
      .get(endpoint)
      .then((res) => setStats(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.role]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.firstName}! 👋
        </h1>
        <p className="text-sm text-gray-500">
          Here's what's happening with your {user?.role === 'student' ? 'learning' : 'platform'} today.
        </p>
      </div>

      {/* Admin / Instructor Stats */}
      {(user?.role === 'admin' || user?.role === 'instructor') && stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={Users}
              label="Total Users"
              value={stats.overview?.totalUsers ?? stats.totalStudents ?? 0}
              color="bg-blue-50 text-blue-600"
            />
            <StatCard
              icon={BookOpen}
              label="Total Courses"
              value={stats.overview?.totalCourses ?? stats.totalCourses ?? 0}
              color="bg-purple-50 text-purple-600"
            />
            <StatCard
              icon={GraduationCap}
              label="Enrollments"
              value={stats.overview?.totalEnrollments ?? stats.totalEnrollments ?? 0}
              color="bg-green-50 text-green-600"
            />
            <StatCard
              icon={DollarSign}
              label="Revenue"
              value={`$${(stats.overview?.totalRevenue ?? 0).toLocaleString()}`}
              color="bg-amber-50 text-amber-600"
            />
          </div>

          {/* Charts row */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Enrollment Trend */}
            <div className="card">
              <h3 className="mb-4 text-sm font-semibold text-gray-700">Enrollment Trend</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={stats.enrollmentTrend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Top Courses */}
            <div className="card">
              <h3 className="mb-4 text-sm font-semibold text-gray-700">Top Courses</h3>
              {(stats.topCourses || []).slice(0, 5).map((course: any, idx: number) => (
                <div
                  key={course.id || idx}
                  className="flex items-center justify-between border-b border-gray-100 py-3 last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white"
                      style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-sm font-medium text-gray-700">{course.title}</span>
                  </div>
                  <span className="badge bg-primary-100 text-primary-700">
                    {course.enrollments || course.totalEnrollments} enrolled
                  </span>
                </div>
              ))}
              {(!stats.topCourses || stats.topCourses.length === 0) && (
                <p className="py-8 text-center text-sm text-gray-400">No course data yet</p>
              )}
            </div>
          </div>
        </>
      )}

      {/* Student Stats */}
      {user?.role === 'student' && stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={BookOpen}
              label="Enrolled Courses"
              value={stats.enrolledCourses?.length ?? 0}
              color="bg-blue-50 text-blue-600"
            />
            <StatCard
              icon={Award}
              label="Completed"
              value={
                stats.enrolledCourses?.filter((c: any) => c.status === 'completed').length ?? 0
              }
              color="bg-green-50 text-green-600"
            />
            <StatCard
              icon={TrendingUp}
              label="Avg Progress"
              value={`${Math.round(
                (stats.enrolledCourses || []).reduce(
                  (sum: number, c: any) => sum + (c.progress || 0),
                  0,
                ) / Math.max((stats.enrolledCourses || []).length, 1),
              )}%`}
              color="bg-purple-50 text-purple-600"
            />
            <StatCard
              icon={Clock}
              label="Learning Streak"
              value={`${stats.learningStreak ?? 0} days`}
              color="bg-amber-50 text-amber-600"
            />
          </div>

          {/* My Courses quick view */}
          <div className="card">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-700">Continue Learning</h3>
              <Link
                to="/my-learning"
                className="flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-700"
              >
                View all <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="space-y-3">
              {(stats.enrolledCourses || []).slice(0, 4).map((enrollment: any) => (
                <Link
                  key={enrollment.id}
                  to={`/courses/${enrollment.courseId}`}
                  className="flex items-center justify-between rounded-lg border border-gray-100 p-3 hover:bg-gray-50 transition-all"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      {enrollment.courseTitle || 'Course'}
                    </p>
                    <p className="text-xs text-gray-400">
                      {enrollment.completedLessons?.length || 0} lessons completed
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-24 overflow-hidden rounded-full bg-gray-200">
                      <div
                        className="h-full rounded-full bg-primary-600"
                        style={{ width: `${enrollment.progress || 0}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-gray-500">
                      {enrollment.progress || 0}%
                    </span>
                  </div>
                </Link>
              ))}
              {(!stats.enrolledCourses || stats.enrolledCourses.length === 0) && (
                <div className="py-6 text-center">
                  <p className="text-sm text-gray-400 mb-2">No courses yet</p>
                  <Link to="/courses" className="btn-primary text-xs">
                    Browse Courses
                  </Link>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: any;
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}>
        <Icon className="h-6 w-6" />
      </div>
      <div>
        <p className="text-xs font-medium text-gray-500">{label}</p>
        <p className="text-xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  );
}
