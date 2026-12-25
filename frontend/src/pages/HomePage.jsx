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
      : data.topRated
    : [];

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-medium text-sky-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Learnova • Học tập đổi mới, phát triển không ngừng
            </span>
            <h1 className="mt-4 text-3xl font-bold leading-[1.2] tracking-tight sm:text-[42px]">
              Nâng tầm tri thức số cùng{' '}
              <span className="bg-gradient-to-r from-sky-400 to-blue-400 bg-clip-text text-transparent">
                Learnova
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate-300 sm:text-base">
              Khóa học thực chiến về Thương mại điện tử, Dữ liệu, Power BI &amp; Công nghệ Web — tích hợp Diễn đàn, Hỏi đáp Q&amp;A và Thanh toán liên ngân hàng VNPay bảo mật.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/courses"
                className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-600/25 transition hover:bg-orange-500"
              >
                Khám phá khóa học
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/forum"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/10"
              >
                <MessageSquare className="h-4 w-4 text-sky-300" />
                Diễn đàn &amp; Q&amp;A
              </Link>
            </div>

            {data?.stats && (
              <div className="mt-9 grid grid-cols-3 gap-4 border-t border-white/10 pt-6 sm:flex sm:items-center sm:gap-8">
                <div>
                  <div className="text-xl font-bold text-white sm:text-2xl">{data.stats.totalCourses}+</div>
                  <div className="text-xs text-slate-400">Khóa học</div>
                </div>
                <div className="hidden h-8 w-px bg-white/10 sm:block" />
                <div>
                  <div className="text-xl font-bold text-sky-400 sm:text-2xl">{data.stats.totalInstructors}</div>
                  <div className="text-xs text-slate-400">Giảng viên</div>
                </div>
                <div className="hidden h-8 w-px bg-white/10 sm:block" />
                <div>
                  <div className="text-xl font-bold text-orange-400 sm:text-2xl">{data.stats.totalEnrollments}+</div>
                  <div className="text-xs text-slate-400">Lượt đăng ký</div>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-2 shadow-2xl">
              <img
                src="/images/hero-learning.jpg"
                alt="Learnova — Học tập đổi mới, phát triển không ngừng"
                className="aspect-video w-full rounded-2xl object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Danh mục nổi bật</h2>
            <p className="mt-1 text-sm text-slate-500">Lộ trình bài bản cho khối ngành Thông tin quản lý &amp; Kinh tế số</p>
          </div>
          <Link to="/courses" className="text-sm font-semibold text-blue-700 hover:underline">
            Xem tất cả →
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          {(data?.categories || []).map((cat) => {
            const Icon = ICON_MAP[cat.icon] || BookOpen;
            return (
              <Link
                key={cat.id}
                to={`/courses?category=${cat.slug}`}
                className="card-hover group flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 hover:border-blue-300"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-blue-700 group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-slate-900 sm:text-sm">{cat.name}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">{cat.courseCount} khóa học</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Course Showcase Tabs: Bestsellers / Top Rated + Newest */}
      <section className="border-y border-slate-200/70 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Khóa học tiêu biểu</h2>
              <p className="mt-1 text-sm text-slate-500">Những khóa học được đăng ký và đánh giá cao nhất</p>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1">
              {[
                { key: 'bestsellers', label: 'Bán chạy nhất' },
                { key: 'topRated', label: 'Đánh giá cao' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    activeTab === t.key
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {tabCourses.slice(0, 4).map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>

          {data?.newest && (
            <div className="mt-12 border-t border-slate-100 pt-10">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Khóa học mới ra mắt</h2>
                <Link to="/courses?sort=newest" className="text-sm font-semibold text-blue-700 hover:underline">
                  Khám phá thêm →
                </Link>
              </div>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {data.newest.slice(0, 4).map((course) => (
                  <CourseCard key={`new-${course.id}`} course={course} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Platform Benefits - Clean Light Bento Strip */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Vì sao chọn học cùng Learnova?
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Quy trình học tập khép kín từ lựa chọn khóa học, thanh toán an toàn đến thực hành và tương tác cộng đồng.
          </p>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: ShieldCheck,
              title: 'Thanh toán VNPay bảo mật',
              desc: 'Cổng thanh toán liên ngân hàng chuẩn HMAC-SHA512, đối soát tự động.',
            },
            {
              icon: MessageSquare,
              title: 'Diễn đàn & Hỏi đáp 24/7',
              desc: 'Thảo luận bài học, đặt câu hỏi Q&A trực tiếp cùng giảng viên.',
            },
            {
              icon: CheckCircle2,
              title: 'Theo dõi tiến độ chi tiết',
              desc: 'Đánh dấu hoàn thành từng bài giảng, lưu tiến trình tự động theo %.',
            },
            {
              icon: Award,
              title: 'Giảng viên giàu kinh nghiệm',
              desc: 'Giảng viên Đại học Nha Trang và chuyên gia doanh nghiệp hướng dẫn.',
            },
          ].map((b) => (
            <div key={b.title} className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <b.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-slate-900">{b.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{b.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Instructors */}
      <section className="border-y border-slate-200/70 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Giảng viên nổi bật</h2>
          <p className="mt-1 text-sm text-slate-500">Đội ngũ chuyên gia đồng hành cùng bạn trong suốt quá trình học</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {(data?.instructors || []).map((inst) => (
              <div
                key={inst.id}
                className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 text-center transition hover:border-blue-300 hover:bg-white"
              >
                <img
                  src={inst.avatarUrl || '/images/avatars/inst-1.svg'}
                  alt={inst.fullName}
                  className="h-18 w-18 rounded-full object-cover shadow-sm ring-4 ring-white"
                />
                <h3 className="mt-3 text-sm font-semibold text-slate-900">{inst.fullName}</h3>
                <p className="mt-1 line-clamp-2 text-xs font-medium text-blue-700">{inst.headline}</p>
                <div className="mt-auto flex items-center gap-3 pt-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5 text-slate-400" /> {inst.courseCount} khóa
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-slate-400" /> {inst.totalStudents} HV
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Đánh giá từ học viên</h2>
        <p className="mt-1 text-sm text-slate-500">Phản hồi thực tế từ sinh viên đã hoàn thành khóa học</p>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {(data?.testimonials || []).slice(0, 3).map((t) => (
            <div key={t.id} className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6">
              <div>
                <div className="flex items-center gap-0.5 text-amber-500">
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
                  className="h-9 w-9 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900">{t.studentName}</div>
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
