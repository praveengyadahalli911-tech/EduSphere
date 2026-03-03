import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import api from '../lib/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { TrendingUp, Users, BookOpen, DollarSign, Target } from 'lucide-react';

const COLORS = ['#4F46E5', '#7C3AED', '#EC4899', '#F59E0B', '#10B981', '#6366F1'];

export default function AnalyticsPage() {
  const user = useAuthStore((s) => s.user);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const endpoint =
      user?.role === 'admin'
        ? '/analytics/admin/dashboard'
        : '/analytics/instructor/dashboard';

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

  if (!stats) {
    return <div className="card py-12 text-center text-gray-400">No analytics data available</div>;
  }

  // Revenue monthly data
  const revenueData = stats.revenueStats?.monthlyRevenue || [];

  // Category distribution (mock from top courses)
  const categoryData = (stats.topCourses || []).reduce((acc: any[], course: any) => {
    const category = course.category || 'Other';
    const existing = acc.find((a) => a.name === category);
    if (existing) {
      existing.value += course.enrollments || course.totalEnrollments || 1;
    } else {
      acc.push({ name: category, value: course.enrollments || course.totalEnrollments || 1 });
    }
    return acc;
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-sm text-gray-500">Platform performance insights</p>
      </div>

      {/* KPI Cards */}
      {user?.role === 'admin' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KPICard
            icon={Users}
            label="Total Users"
            value={stats.overview?.totalUsers ?? 0}
            change="+12%"
            color="bg-blue-50 text-blue-600"
          />
          <KPICard
            icon={BookOpen}
            label="Active Courses"
            value={stats.overview?.activeCourses ?? stats.overview?.totalCourses ?? 0}
            change="+5%"
            color="bg-purple-50 text-purple-600"
          />
          <KPICard
            icon={Target}
            label="Completion Rate"
            value={`${stats.overview?.completionRate ?? 0}%`}
            change="+3%"
            color="bg-green-50 text-green-600"
          />
          <KPICard
            icon={DollarSign}
            label="Total Revenue"
            value={`$${(stats.overview?.totalRevenue ?? 0).toLocaleString()}`}
            change="+8%"
            color="bg-amber-50 text-amber-600"
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Enrollment Trend */}
        <div className="card">
          <h3 className="mb-4 text-sm font-semibold text-gray-700">Enrollment Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={stats.enrollmentTrend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#4F46E5"
                strokeWidth={2}
                dot={{ fill: '#4F46E5', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Revenue Chart */}
        <div className="card">
          <h3 className="mb-4 text-sm font-semibold text-gray-700">Revenue (Monthly)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip formatter={(value: any) => `$${value.toLocaleString()}`} />
              <Bar dataKey="revenue" fill="#7C3AED" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Category Distribution */}
        <div className="card">
          <h3 className="mb-4 text-sm font-semibold text-gray-700">Course Categories</h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  innerRadius={60}
                  paddingAngle={4}
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                >
                  {categoryData.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[300px] items-center justify-center text-sm text-gray-400">
              No category data
            </div>
          )}
        </div>

        {/* Top Performing Courses */}
        <div className="card">
          <h3 className="mb-4 text-sm font-semibold text-gray-700">Top Courses by Enrollment</h3>
          <div className="space-y-3">
            {(stats.topCourses || []).slice(0, 6).map((course: any, idx: number) => {
              const maxEnroll = Math.max(
                ...(stats.topCourses || []).map(
                  (c: any) => c.enrollments || c.totalEnrollments || 0,
                ),
                1,
              );
              const enrollments = course.enrollments || course.totalEnrollments || 0;
              const pct = (enrollments / maxEnroll) * 100;

              return (
                <div key={course.id || idx}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-700 truncate max-w-[70%]">
                      {course.title}
                    </span>
                    <span className="text-xs text-gray-400">{enrollments}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: COLORS[idx % COLORS.length],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function KPICard({
  icon: Icon,
  label,
  value,
  change,
  color,
}: {
  icon: any;
  label: string;
  value: string | number;
  change: string;
  color: string;
}) {
  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
        <span className="flex items-center gap-1 text-xs font-medium text-green-600">
          <TrendingUp className="h-3 w-3" /> {change}
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500">{label}</p>
    </div>
  );
}
