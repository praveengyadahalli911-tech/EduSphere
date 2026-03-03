import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import type { Course } from '../types';
import { Search, Filter, BookOpen, Star, Users as UsersIcon } from 'lucide-react';
import { cn, getDifficultyColor, formatCurrency } from '../lib/utils';

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 12;

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    if (difficulty) params.set('difficulty', difficulty);

    api
      .get(`/courses?${params}`)
      .then((res) => {
        setCourses(res.data.data || res.data);
        setTotal(res.data.total || 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, search, category, difficulty]);

  const categories = [
    'Web Development',
    'Data Science',
    'Cloud Computing',
    'Mobile Development',
    'Cybersecurity',
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Courses</h1>
          <p className="text-sm text-gray-500">{total} courses available</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search courses..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="input-field pl-10"
          />
        </div>
        <select
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(1); }}
          className="input-field w-auto"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={difficulty}
          onChange={(e) => { setDifficulty(e.target.value); setPage(1); }}
          className="input-field w-auto"
        >
          <option value="">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
          <option value="expert">Expert</option>
        </select>
      </div>

      {/* Course Grid */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="mb-4 h-40 rounded-lg bg-gray-200" />
              <div className="mb-2 h-5 w-3/4 rounded bg-gray-200" />
              <div className="mb-4 h-4 w-full rounded bg-gray-100" />
              <div className="flex gap-2">
                <div className="h-6 w-16 rounded-full bg-gray-200" />
                <div className="h-6 w-16 rounded-full bg-gray-200" />
              </div>
            </div>
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="card flex flex-col items-center py-16">
          <BookOpen className="mb-4 h-12 w-12 text-gray-300" />
          <p className="text-lg font-medium text-gray-500">No courses found</p>
          <p className="text-sm text-gray-400">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Link
              key={course.id}
              to={`/courses/${course.id}`}
              className="card group overflow-hidden p-0 transition-all hover:shadow-md hover:-translate-y-0.5"
            >
              {/* Thumbnail */}
              <div className="relative h-44 bg-gradient-to-br from-primary-500 to-accent-600">
                {course.thumbnail ? (
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <BookOpen className="h-12 w-12 text-white/40" />
                  </div>
                )}
                {course.price > 0 && (
                  <span className="absolute right-3 top-3 rounded-lg bg-white/90 px-2.5 py-1 text-sm font-bold text-gray-900 backdrop-blur-sm">
                    {formatCurrency(course.price)}
                  </span>
                )}
                {course.price === 0 && (
                  <span className="absolute right-3 top-3 rounded-lg bg-green-500 px-2.5 py-1 text-sm font-bold text-white">
                    Free
                  </span>
                )}
              </div>

              <div className="p-5">
                <div className="mb-2 flex items-center gap-2">
                  <span className={cn('badge', getDifficultyColor(course.difficulty))}>
                    {course.difficulty}
                  </span>
                  <span className="badge bg-gray-100 text-gray-600">{course.category}</span>
                </div>

                <h3 className="mb-1 text-base font-semibold text-gray-900 group-hover:text-primary-600 line-clamp-2">
                  {course.title}
                </h3>
                <p className="mb-3 line-clamp-2 text-sm text-gray-500">
                  {course.shortDescription || course.description}
                </p>

                <div className="flex items-center justify-between text-xs text-gray-400">
                  <div className="flex items-center gap-1">
                    <UsersIcon className="h-3.5 w-3.5" />
                    {course.totalEnrollments || 0} enrolled
                  </div>
                  {course.averageRating > 0 && (
                    <div className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {course.averageRating.toFixed(1)}
                    </div>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {total > limit && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="btn-secondary text-xs"
          >
            Previous
          </button>
          <span className="text-sm text-gray-500">
            Page {page} of {Math.ceil(total / limit)}
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= Math.ceil(total / limit)}
            className="btn-secondary text-xs"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
