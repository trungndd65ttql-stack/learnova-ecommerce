import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, DollarSign, HelpCircle, Plus, Star, Trash2, Users } from 'lucide-react';
import { apiFetch, formatDate, formatVnd } from '../api';
import { useAuth } from '../context/AuthContext';

export default function InstructorDashboardPage() {
  const { user, showToast } = useAuth();
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [tab, setTab] = useState('courses');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [courseForm, setCourseForm] = useState({
    categoryId: 1,
    title: '',
    shortDescription: '',
    description: '',
    thumbnailUrl: '/images/courses/thuong-mai-dien-tu.jpg',
    price: 790000,
    discountPrice: 499000,
    level: 'Cơ bản',
    totalDurationMinutes: 240,
    status: 'Published',
  });

  // Curriculum manager state
  const [managingCourse, setManagingCourse] = useState(null);
  const [secTitle, setSecTitle] = useState('');
  const [lessonForm, setLessonForm] = useState({ sectionId: '', title: '', contentType: 'video', articleContent: '', durationMinutes: 15, isPreview: true });

  const load = () => {
    apiFetch('/instructor/dashboard').then(setData).catch(() => {});
  };

  useEffect(() => {
    if (user && (user.role === 'Instructor' || user.role === 'Admin')) {
      load();
      apiFetch('/courses/categories').then(setCategories).catch(() => {});
    }
  }, [user]);

  if (!user || (user.role !== 'Instructor' && user.role !== 'Admin')) {
    return <div className="p-12 text-center font-bold text-red-600">Bạn không có quyền truy cập trang Giảng viên.</div>;
  }

  if (!data) return <div className="p-12 text-center text-sm">Đang tải Dashboard Giảng viên...</div>;

  const openCourseCurriculum = async (slug) => {
    const res = await apiFetch(`/courses/${slug}`);
    setManagingCourse(res);
    if (res.curriculum.length > 0) {
      setLessonForm((p) => ({ ...p, sectionId: String(res.curriculum[0].id) }));
    }
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...courseForm,
        categoryId: Number(courseForm.categoryId),
        price: Number(courseForm.price),
        discountPrice: courseForm.discountPrice === '' ? null : Number(courseForm.discountPrice),
        totalDurationMinutes: Number(courseForm.totalDurationMinutes),
        isFeatured: false,
        isBestseller: false,
      };
      if (editingId) {
        await apiFetch(`/instructor/courses/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Đã cập nhật khóa học!');
      } else {
        await apiFetch('/instructor/courses', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Đã tạo khóa học mới!');
      }
      setShowForm(false);
      setEditingId(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCourse = async (id) => {
    try {
      const res = await apiFetch(`/instructor/courses/${id}`, { method: 'DELETE' });
      showToast(res.message);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddSection = async (e) => {
    e.preventDefault();
    if (!managingCourse) return;
    await apiFetch('/instructor/sections', {
      method: 'POST',
      body: JSON.stringify({ courseId: managingCourse.course.id, title: secTitle, sortOrder: managingCourse.curriculum.length + 1 }),
    });
    setSecTitle('');
    openCourseCurriculum(managingCourse.course.slug);
    showToast('Đã thêm chương học!');
  };

  const handleAddLesson = async (e) => {
    e.preventDefault();
    await apiFetch('/instructor/lessons', {
      method: 'POST',
      body: JSON.stringify({
        sectionId: Number(lessonForm.sectionId),
        title: lessonForm.title,
        contentType: lessonForm.contentType,
        videoUrl: lessonForm.contentType === 'video' ? 'lesson-demo' : null,
        articleContent: lessonForm.articleContent,
        durationMinutes: Number(lessonForm.durationMinutes),
        isPreview: lessonForm.isPreview,
        sortOrder: 1,
      }),
    });
    setLessonForm((p) => ({ ...p, title: '', articleContent: '' }));
    openCourseCurriculum(managingCourse.course.slug);
    showToast('Đã thêm bài giảng!');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 p-6 text-white">
        <div className="flex items-center gap-4">
          <img src={data.profile.avatarUrl || '/images/avatars/inst-1.svg'} alt={data.profile.fullName} className="h-14 w-14 rounded-full ring-2 ring-blue-400" />
          <div>
            <span className="text-xs font-bold uppercase text-sky-400">Dashboard Giảng viên</span>
            <h1 className="text-xl font-extrabold sm:text-2xl">{data.profile.fullName}</h1>
            <p className="text-xs text-slate-300">{data.profile.headline}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link to="/qa" className="rounded-xl bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20">
            Trả lời Q&amp;A ({data.summary.unresolvedQuestions})
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setShowForm(!showForm);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold hover:bg-orange-700"
          >
            <Plus className="h-4 w-4" /> Tạo khóa học
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Khóa học phụ trách', val: data.summary.totalCourses, icon: BookOpen, color: 'text-blue-700 bg-blue-50' },
          { label: 'Tổng học viên', val: data.summary.totalStudents, icon: Users, color: 'text-emerald-700 bg-emerald-50' },
          { label: 'Doanh thu khóa học', val: formatVnd(data.summary.totalRevenue), icon: DollarSign, color: 'text-orange-700 bg-orange-50' },
          { label: 'Đánh giá trung bình', val: `${Number(data.summary.avgRating).toFixed(1)} ★`, icon: Star, color: 'text-amber-700 bg-amber-50' },
        ].map((k) => (
          <div key={k.label} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${k.color}`}>
              <k.icon className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">{k.label}</div>
              <div className="text-xl font-extrabold text-slate-900">{k.val}</div>
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <form onSubmit={handleSaveCourse} className="mt-6 grid gap-4 rounded-2xl border border-blue-200 bg-white p-6 shadow-sm sm:grid-cols-2">
          <h2 className="sm:col-span-2 text-base font-extrabold text-slate-900">
            {editingId ? 'Chỉnh sửa khóa học' : 'Tạo khóa học mới'}
          </h2>
          <input required value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} placeholder="Tên khóa học..." className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-2" />
          <select value={courseForm.categoryId} onChange={(e) => setCourseForm({ ...courseForm, categoryId: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={courseForm.level} onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
            <option value="Cơ bản">Cơ bản</option>
            <option value="Trung cấp">Trung cấp</option>
            <option value="Nâng cao">Nâng cao</option>
          </select>
          <input type="number" value={courseForm.price} onChange={(e) => setCourseForm({ ...courseForm, price: e.target.value })} placeholder="Giá gốc" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          <input type="number" value={courseForm.discountPrice} onChange={(e) => setCourseForm({ ...courseForm, discountPrice: e.target.value })} placeholder="Giá khuyến mãi" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          <input required value={courseForm.shortDescription} onChange={(e) => setCourseForm({ ...courseForm, shortDescription: e.target.value })} placeholder="Mô tả ngắn..." className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-2" />
          <textarea required rows={3} value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} placeholder="Mô tả chi tiết..." className="rounded-xl border border-slate-300 p-3 text-sm sm:col-span-2" />
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white">Lưu khóa học</button>
            <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm">Hủy</button>
          </div>
        </form>
      )}

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { id: 'courses', label: 'Khóa học của tôi' },
          { id: 'students', label: `Học viên (${data.students.length})` },
          { id: 'reviews', label: `Đánh giá (${data.reviews.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-sm font-bold ${tab === t.id ? 'bg-blue-700 text-white' : 'bg-white text-slate-700 border border-slate-200'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'courses' && (
        <div className="mt-4 space-y-4">
          {data.courses.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-4">
                <img src={c.thumbnailUrl} alt={c.title} className="h-16 w-28 rounded-xl object-cover" />
                <div>
                  <div className="text-xs font-bold text-blue-700">{c.categoryName} • {c.status}</div>
                  <h3 className="text-sm font-extrabold text-slate-900">{c.title}</h3>
                  <div className="mt-1 text-xs text-slate-500">
                    Học viên: <strong>{c.studentCount}</strong> • Doanh thu: <strong>{formatVnd(c.revenue)}</strong>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openCourseCurriculum(c.slug)}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
                >
                  Chương &amp; Bài giảng
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(c.id);
                    setCourseForm({
                      categoryId: c.categoryId,
                      title: c.title,
                      shortDescription: c.shortDescription,
                      description: c.description,
                      thumbnailUrl: c.thumbnailUrl,
                      price: c.price,
                      discountPrice: c.discountPrice ?? '',
                      level: c.level,
                      totalDurationMinutes: c.totalDurationMinutes,
                      status: c.status,
                    });
                    setShowForm(true);
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700"
                >
                  Sửa
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCourse(c.id)}
                  className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

          {managingCourse && (
            <div className="rounded-2xl border-2 border-blue-600 bg-white p-6 shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-extrabold text-slate-900">
                  Quản lý bài giảng: {managingCourse.course.title}
                </h3>
                <button type="button" onClick={() => setManagingCourse(null)} className="text-xs font-bold text-slate-500">Đóng</button>
              </div>

              <div className="mt-4 grid gap-6 md:grid-cols-2">
                <form onSubmit={handleAddSection} className="space-y-2 rounded-xl bg-slate-50 p-4">
                  <div className="text-xs font-bold text-slate-800">Thêm chương mới</div>
                  <div className="flex gap-2">
                    <input required value={secTitle} onChange={(e) => setSecTitle(e.target.value)} placeholder="Tên chương..." className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
                    <button type="submit" className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white">Thêm</button>
                  </div>
                </form>

                <form onSubmit={handleAddLesson} className="space-y-2 rounded-xl bg-slate-50 p-4">
                  <div className="text-xs font-bold text-slate-800">Thêm bài giảng mới</div>
                  <select value={lessonForm.sectionId} onChange={(e) => setLessonForm({ ...lessonForm, sectionId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs">
                    {managingCourse.curriculum.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>
                  <input required value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} placeholder="Tên bài giảng..." className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs" />
                  <textarea rows={2} value={lessonForm.articleContent} onChange={(e) => setLessonForm({ ...lessonForm, articleContent: e.target.value })} placeholder="Nội dung bài học..." className="w-full rounded-lg border border-slate-300 p-2 text-xs" />
                  <button type="submit" className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white">Thêm bài giảng</button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'students' && (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Học viên</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Khóa học</th>
                <th className="px-4 py-3">Ngày tham gia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.students.map((s, idx) => (
                <tr key={idx}>
                  <td className="px-4 py-3 font-semibold">{s.fullName}</td>
                  <td className="px-4 py-3 text-slate-600">{s.email}</td>
                  <td className="px-4 py-3 text-blue-700">{s.courseTitle}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDate(s.enrolledAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="mt-4 space-y-3">
          {data.reviews.map((r) => (
            <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex justify-between text-xs">
                <strong>{r.studentName} — {r.courseTitle}</strong>
                <span className="text-amber-500">{'★'.repeat(r.rating)}</span>
              </div>
              <p className="mt-1 text-sm text-slate-700">{r.comment}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
