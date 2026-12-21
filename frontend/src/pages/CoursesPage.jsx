import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search, SlidersHorizontal } from 'lucide-react';
import { apiFetch } from '../api';
import CourseCard from '../components/CourseCard';

export default function CoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [result, setResult] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || 'all';
  const priceRange = searchParams.get('priceRange') || 'all';
  const level = searchParams.get('level') || 'all';
  const minRating = searchParams.get('minRating') || '0';
  const sort = searchParams.get('sort') || 'popular';
  const page = Number(searchParams.get('page') || 1);

  const [searchInput, setSearchInput] = useState(q);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    apiFetch('/courses/categories').then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({
      q,
      category,
      priceRange,
      level,
      minRating,
      sort,
      page: String(page),
      pageSize: '9',
    });
    apiFetch(`/courses?${qs.toString()}`)
      .then(setResult)
      .finally(() => setLoading(false));
  }, [q, category, priceRange, level, minRating, sort, page]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === '0') next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateFilter('q', searchInput.trim());
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Danh mục khóa học</h1>
          <p className="mt-1 text-sm text-slate-600">
            Tìm thấy <strong className="text-blue-700">{result.total}</strong> khóa học phù hợp
          </p>
        </div>
        <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 md:w-96">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm tên khóa học, giảng viên..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-600"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
          >
            Tìm
          </button>
        </form>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Sidebar Filters */}
        <aside className="space-y-6 lg:col-span-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="inline-flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Filter className="h-4 w-4 text-blue-700" />
                Bộ lọc khóa học
              </span>
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                Đặt lại
              </button>
            </div>

            <div className="mt-4 space-y-5">
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Danh mục</label>
                <select
                  value={category}
                  onChange={(e) => updateFilter('category', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <option value="all">Tất cả danh mục</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name} ({c.courseCount})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Mức giá</label>
                <select
                  value={priceRange}
                  onChange={(e) => updateFilter('priceRange', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <option value="all">Tất cả mức giá</option>
                  <option value="free">Miễn phí (0đ)</option>
                  <option value="under500">Dưới 500.000đ</option>
                  <option value="500to1000">500.000đ - 1.000.000đ</option>
                  <option value="over1000">Trên 1.000.000đ</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Trình độ</label>
                <select
                  value={level}
                  onChange={(e) => updateFilter('level', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <option value="all">Tất cả trình độ</option>
                  <option value="Cơ bản">Cơ bản</option>
                  <option value="Trung cấp">Trung cấp</option>
                  <option value="Nâng cao">Nâng cao</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Đánh giá tối thiểu</label>
                <select
                  value={minRating}
                  onChange={(e) => updateFilter('minRating', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <option value="0">Tất cả đánh giá</option>
                  <option value="4.5">Từ 4.5 sao trở lên</option>
                  <option value="4">Từ 4.0 sao trở lên</option>
                  <option value="3">Từ 3.0 sao trở lên</option>
                </select>
              </div>
            </div>
          </div>
        </aside>

        {/* Course Grid */}
        <div className="lg:col-span-9">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
              <SlidersHorizontal className="h-4 w-4 text-blue-700" />
              Sắp xếp theo
            </span>
            <select
              value={sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-800"
            >
              <option value="popular">Phổ biến nhất</option>
              <option value="newest">Mới nhất</option>
              <option value="rating">Đánh giá cao nhất</option>
              <option value="price_asc">Giá: Thấp đến cao</option>
              <option value="price_desc">Giá: Cao đến thấp</option>
            </select>
          </div>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-80 animate-pulse rounded-2xl bg-slate-200" />
              ))}
            </div>
          ) : result.items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-base font-bold text-slate-800">Không tìm thấy khóa học phù hợp.</p>
              <p className="mt-1 text-sm text-slate-500">Hãy thử xóa bớt bộ lọc hoặc nhập từ khóa khác.</p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {result.items.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}

          {result.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              {Array.from({ length: result.totalPages }).map((_, idx) => {
                const p = idx + 1;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => updateFilter('page', String(p))}
                    className={`h-10 w-10 rounded-xl text-sm font-bold transition ${
                      p === result.page
                        ? 'bg-blue-700 text-white shadow'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
