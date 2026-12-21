import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, Circle, FileText, Lock, PlayCircle } from 'lucide-react';
import { apiFetch, formatDate } from '../api';
import { useAuth } from '../context/AuthContext';

export function MyCoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    if (user) apiFetch('/learning/my-courses').then(setCourses).catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-base font-bold">Vui lòng đăng nhập để xem khóa học của bạn.</p>
        <Link to="/login" className="mt-4 inline-block rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-bold text-white">
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
        <BookOpen className="h-7 w-7 text-blue-700" /> Khóa học của tôi
      </h1>
      <p className="mt-1 text-sm text-slate-600">Tiếp tục lộ trình học tập và theo dõi phần trăm hoàn thành</p>

      {courses.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-bold text-slate-800">Bạn chưa sở hữu khóa học nào.</p>
          <Link to="/courses" className="mt-4 inline-block rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white">
            Khám phá khóa học ngay
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <div key={c.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <img src={c.thumbnailUrl} alt={c.title} className="aspect-video w-full object-cover" />
              <div className="flex flex-1 flex-col p-5">
                <span className="text-xs font-bold text-blue-700">{c.categoryName}</span>
                <h2 className="mt-1 line-clamp-2 text-base font-extrabold text-slate-900">{c.title}</h2>
                <div className="mt-1 text-xs text-slate-500">Giảng viên: {c.instructorName} • Ngày kích hoạt: {formatDate(c.enrolledAt)}</div>

                <div className="mt-4">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-600">Tiến độ: {c.completedLessons}/{c.totalLessons} bài</span>
                    <span className="text-blue-700">{c.progressPercent}%</span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-blue-700 transition-all" style={{ width: `${c.progressPercent}%` }} />
                  </div>
                </div>

                <div className="mt-5 flex gap-2">
                  <Link
                    to={`/learn/${c.id}`}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-700 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
                  >
                    <PlayCircle className="h-4 w-4" /> Vào học
                  </Link>
                  <Link
                    to={`/courses/${c.slug}?tab=reviews`}
                    className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Đánh giá
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function CoursePlayerPage() {
  const { courseId } = useParams();
  const { showToast } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [activeLesson, setActiveLesson] = useState(null);

  useEffect(() => {
    apiFetch(`/learning/course/${courseId}`)
      .then((res) => {
        setData(res);
        const firstLesson = res.curriculum?.[0]?.lessons?.[0];
        if (firstLesson) setActiveLesson(firstLesson);
      })
      .catch((err) => setError(err.message));
  }, [courseId]);

  const handleToggleComplete = async (lessonId) => {
    try {
      const res = await apiFetch(`/learning/lessons/${lessonId}/toggle-complete`, { method: 'POST' });
      setData((prev) => ({
        ...prev,
        completedLessons: res.completedLessons,
        totalLessons: res.totalLessons,
        progressPercent: res.progressPercent,
        curriculum: prev.curriculum.map((sec) => ({
          ...sec,
          lessons: sec.lessons.map((l) => (l.id === lessonId ? { ...l, isCompleted: res.isCompleted } : l)),
        })),
      }));
      if (activeLesson?.id === lessonId) {
        setActiveLesson((prev) => ({ ...prev, isCompleted: res.isCompleted }));
      }
      showToast(res.isCompleted ? 'Đã đánh dấu hoàn thành bài học!' : 'Đã bỏ đánh dấu hoàn thành.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Lock className="mx-auto h-14 w-14 text-red-600" />
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Không có quyền truy cập bài giảng</h1>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <Link to="/courses" className="mt-6 inline-block rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white">
          Quay lại danh sách khóa học
        </Link>
      </div>
    );
  }

  if (!data) return <div className="p-10 text-center text-sm">Đang tải nội dung bài học...</div>;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 p-5 text-white">
        <div>
          <span className="text-xs font-bold text-sky-400">{data.course.categoryName}</span>
          <h1 className="text-lg font-extrabold sm:text-2xl">{data.course.title}</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right text-xs">
            <div>Hoàn thành: <strong>{data.completedLessons}/{data.totalLessons}</strong> bài</div>
            <div className="text-lg font-extrabold text-emerald-400">{data.progressPercent}%</div>
          </div>
          <Link to={`/courses/${data.course.slug}?tab=qa`} className="rounded-xl bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20">
            Hỏi đáp Q&amp;A
          </Link>
          <Link to="/forum" className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold hover:bg-blue-700">
            Diễn đàn
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Main Lesson Viewer */}
        <div className="lg:col-span-8">
          {activeLesson && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="bg-slate-950 p-6 text-white sm:p-10">
                <div className="flex items-center gap-2 text-xs font-bold uppercase text-sky-400">
                  {activeLesson.contentType === 'video' ? <PlayCircle className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                  {activeLesson.contentType === 'video' ? 'Bài giảng Video' : 'Tài liệu đọc chuyên sâu'} • {activeLesson.durationMinutes} phút
                </div>
                <h2 className="mt-3 text-xl font-extrabold sm:text-2xl">{activeLesson.title}</h2>
                <div className="mt-6 rounded-2xl border border-white/15 bg-white/5 p-6 text-sm leading-relaxed text-slate-200">
                  {activeLesson.articleContent}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                <button
                  type="button"
                  onClick={() => handleToggleComplete(activeLesson.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white transition ${
                    activeLesson.isCompleted ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-700 hover:bg-blue-800'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {activeLesson.isCompleted ? 'Đã hoàn thành bài học' : 'Đánh dấu hoàn thành bài học'}
                </button>
                <Link to={`/courses/${data.course.slug}?tab=reviews`} className="text-xs font-bold text-blue-700 hover:underline">
                  Đánh giá khóa học →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Curriculum Sidebar */}
        <div className="space-y-3 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="border-b border-slate-100 pb-3 text-sm font-extrabold text-slate-900">
              Nội dung khóa học
            </h3>
            <div className="mt-3 space-y-4">
              {data.curriculum.map((sec) => (
                <div key={sec.id}>
                  <div className="text-xs font-extrabold uppercase text-slate-500">{sec.title}</div>
                  <div className="mt-2 space-y-1.5">
                    {sec.lessons.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setActiveLesson(l)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs transition ${
                          activeLesson?.id === l.id ? 'bg-blue-50 font-bold text-blue-800' : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {l.isCompleted ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-slate-300" />
                          )}
                          <span>{l.title}</span>
                        </div>
                        <span className="shrink-0 text-[11px] text-slate-400">{l.durationMinutes}p</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
