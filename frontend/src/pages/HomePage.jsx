import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Code2,
  Database,
  Languages,
  Megaphone,
  MessageSquare,
  Palette,
  ShieldCheck,
  ShoppingBag,
  Star,
  Users,
} from 'lucide-react';
import { apiFetch } from '../api';
import CourseCard from '../components/CourseCard';

const ICON_MAP = {
  ShoppingBag,
  Megaphone,
  Code2,
  Database,
  BarChart3,
  Briefcase,
  Languages,
  Palette,
  BookOpen,
};

export default function HomePage() {
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('bestsellers');

  useEffect(() => {
    apiFetch('/courses/home').then(setData).catch(() => {});
  }, []);

  const tabCourses = data
    ? activeTab === 'bestsellers'
      ? data.bestsellers
      : activeTab === 'newest'
      ? data.newest
      : data.topRated
    : [];

  return (
    <div>
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-blue-900 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-semibold text-blue-200">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Learnova • Học tập đổi mới, phát triển không ngừng
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Nâng tầm tri thức số cùng{' '}
              <span className="text-sky-400">Learnova</span>
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Hệ sinh thái khóa học trực tuyến chuyên sâu về Thương mại điện tử, Dữ liệu, Power BI và Công nghệ Web — tích hợp Diễn đàn thảo luận, Hỏi đáp Q&amp;A trực tiếp cùng giảng viên và Thanh toán liên ngân hàng bảo mật.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/courses"
                className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-600/30 transition hover:bg-orange-500"
              >
                Khám phá khóa học
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/forum"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
              >
                <MessageSquare className="h-4 w-4" />
                Diễn đàn &amp; Q&amp;A
              </Link>
            </div>

            {data?.stats && (
              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
                <div>
                  <div className="text-2xl font-extrabold text-white">{data.stats.totalCourses}+</div>
                  <div className="text-xs text-slate-300">Khóa học chất lượng</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-sky-300">{data.stats.totalInstructors}</div>
                  <div className="text-xs text-slate-300">Giảng viên chuyên gia</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-orange-300">{data.stats.totalEnrollments}+</div>
                  <div className="text-xs text-slate-300">Lượt đăng ký học</div>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            <img
              src="/images/hero-learning.jpg"
              alt="Learnova — Học tập đổi mới, phát triển không ngừng"
              className="aspect-video w-full rounded-3xl object-cover shadow-2xl ring-1 ring-white/15"
            />
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Danh mục nổi bật</h2>
            <p className="mt-1 text-sm text-slate-600">Lộ trình bài bản cho khối ngành Thông tin quản lý &amp; Kinh tế số</p>
          </div>
          <Link to="/courses" className="text-sm font-bold text-blue-700 hover:underline">
            Xem tất cả →
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {(data?.categories || []).map((cat) => {
            const Icon = ICON_MAP[cat.icon] || BookOpen;
            return (
              <Link
                key={cat.id}
                to={`/courses?category=${cat.slug}`}
                className="card-hover group flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-blue-700 group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold text-slate-900">{cat.name}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">{cat.courseCount} khóa học</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Course Showcase Tabs: Bestsellers / Newest / Top Rated */}
      <section className="bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Khóa học tiêu biểu</h2>
              <p className="mt-1 text-sm text-slate-600">Chọn lọc những khóa học được học viên quan tâm nhất</p>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
              {[
                { key: 'bestsellers', label: 'Bán chạy nhất' },
                { key: 'newest', label: 'Khóa học mới' },
                { key: 'topRated', label: 'Đánh giá cao' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${
                    activeTab === t.key
                      ? 'bg-blue-700 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {tabCourses.slice(0, 4).map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>

          {data?.newest && (
            <div className="mt-14">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-extrabold text-slate-900">Khóa học mới cập nhật</h3>
                <Link to="/courses?sort=newest" className="text-sm font-bold text-blue-700 hover:underline">
                  Khám phá thêm →
                </Link>
              </div>
              <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {data.newest.slice(0, 4).map((course) => (
                  <CourseCard key={`new-${course.id}`} course={course} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Platform Benefits */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-r from-slate-900 to-blue-900 p-8 text-white sm:p-12">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Vì sao chọn học cùng Learnova?
            </h2>
            <p className="mt-2 text-sm text-blue-200">
              Quy trình học tập khép kín từ lựa chọn khóa học, thanh toán an toàn đến thực hành và tương tác cộng đồng.
            </p>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: ShieldCheck,
                title: 'Thanh toán VNPay bảo mật',
                desc: 'Tích hợp cổng thanh toán liên ngân hàng chuẩn HMAC-SHA512, kiểm tra đối soát tự động.',
              },
              {
                icon: MessageSquare,
                title: 'Diễn đàn & Hỏi đáp 24/7',
                desc: 'Thảo luận bài học, đặt câu hỏi Q&A trực tiếp và nhận thông báo khi giảng viên giải đáp.',
              },
              {
                icon: CheckCircle2,
                title: 'Theo dõi tiến độ chi tiết',
                desc: 'Đánh dấu hoàn thành từng bài giảng, lưu tiến trình tự động theo phần trăm trên CSDL.',
              },
              {
                icon: Award,
                title: 'Giảng viên giàu kinh nghiệm',
                desc: 'Đội ngũ giảng viên Đại học Nha Trang và chuyên gia doanh nghiệp trực tiếp hướng dẫn.',
              },
            ].map((b) => (
              <div key={b.title} className="rounded-2xl bg-white/10 p-5 backdrop-blur">
                <b.icon className="h-7 w-7 text-orange-400" />
                <h3 className="mt-3 text-base font-bold">{b.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Instructors */}
      <section className="bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Giảng viên nổi bật</h2>
          <p className="mt-1 text-sm text-slate-600">Đội ngũ chuyên gia đồng hành cùng bạn trong suốt quá trình học</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {(data?.instructors || []).map((inst) => (
              <div
                key={inst.id}
                className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center"
              >
                <img
                  src={inst.avatarUrl || '/images/avatars/inst-1.svg'}
                  alt={inst.fullName}
                  className="h-20 w-20 rounded-full object-cover shadow-md ring-4 ring-white"
                />
                <h3 className="mt-3 text-sm font-bold text-slate-900">{inst.fullName}</h3>
                <p className="mt-1 text-xs font-medium text-blue-700">{inst.headline}</p>
                <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" /> {inst.courseCount} khóa
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> {inst.totalStudents} HV
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Đánh giá từ học viên</h2>
        <p className="mt-1 text-sm text-slate-600">Phản hồi thực tế từ sinh viên đã hoàn thành khóa học</p>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {(data?.testimonials || []).slice(0, 3).map((t) => (
            <div key={t.id} className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <div className="flex items-center gap-1 text-amber-500">
                  {Array.from({ length: t.rating }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-amber-500" />
                  ))}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">“{t.comment}”</p>
              </div>
              <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
                <img
                  src={t.studentAvatar || '/images/avatars/student-1.svg'}
                  alt={t.studentName}
                  className="h-10 w-10 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900">{t.studentName}</div>
                  <Link to={`/courses/${t.courseSlug}`} className="block truncate text-xs text-blue-700 hover:underline">
                    {t.courseTitle}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
