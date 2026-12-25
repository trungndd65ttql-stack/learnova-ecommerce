import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  Lock,
  PlayCircle,
  ShoppingCart,
  Star,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import { apiFetch, formatDate, formatDuration, formatVnd } from '../api';
import { useAuth } from '../context/AuthContext';

export default function CourseDetailPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, refreshCart, showToast } = useAuth();

  const [detail, setDetail] = useState(null);
  const [reviewsData, setReviewsData] = useState({ average: 5, total: 0, breakdown: [], items: [] });
  const [questions, setQuestions] = useState([]);
  const [tab, setTab] = useState(searchParams.get('tab') || 'curriculum');
  const [previewLesson, setPreviewLesson] = useState(null);

  // Review form
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  // Q&A form
  const [qaTitle, setQaTitle] = useState('');
  const [qaContent, setQaContent] = useState('');
  const [answerDrafts, setAnswerDrafts] = useState({});

  const loadAll = async () => {
    const res = await apiFetch(`/courses/${slug}`);
    setDetail(res);
    const cid = res.course.id;
    const [rv, qa] = await Promise.all([
      apiFetch(`/courses/${cid}/reviews`),
      apiFetch(`/qa/questions?courseId=${cid}`),
    ]);
    setReviewsData(rv);
    setQuestions(qa);
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, [slug, user]);

  if (!detail) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="h-64 animate-pulse rounded-3xl bg-slate-200" />
      </div>
    );
  }

  const { course, curriculum, isEnrolled } = detail;
  const effectivePrice = course.discountPrice ?? course.price;
  const hasDiscount = course.discountPrice !== null && course.discountPrice < course.price;

  const handleAddToCart = async (goCheckout = false) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (goCheckout) {
      navigate(`/cart?buyNow=${course.id}`);
      return;
    }
    try {
      await apiFetch('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ courseId: course.id }),
      });
      await refreshCart();
      showToast('Đã thêm khóa học vào giỏ hàng!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiFetch(`/courses/${course.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment }),
      });
      setComment('');
      showToast('Đã lưu đánh giá khóa học!');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteReview = async (id) => {
    await apiFetch(`/reviews/${id}`, { method: 'DELETE' });
    showToast('Đã xóa đánh giá.');
    loadAll();
  };

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!user) return navigate('/login');
    try {
      await apiFetch('/qa/questions', {
        method: 'POST',
        body: JSON.stringify({ courseId: course.id, title: qaTitle, content: qaContent }),
      });
      setQaTitle('');
      setQaContent('');
      showToast('Đã gửi câu hỏi tới giảng viên!');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAnswerSubmit = async (questionId) => {
    const content = answerDrafts[questionId];
    if (!content?.trim()) return;
    try {
      await apiFetch(`/qa/questions/${questionId}/answers`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      setAnswerDrafts((prev) => ({ ...prev, [questionId]: '' }));
      showToast('Đã gửi câu trả lời!');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMarkHelpful = async (answerId) => {
    try {
      await apiFetch(`/qa/answers/${answerId}/helpful`, { method: 'POST' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      {/* Dark Navy Course Header */}
      <section className="bg-slate-900 py-12 text-white">
        <div className="mx-auto grid max-w-7xl items-start gap-8 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <span className="inline-block rounded-full bg-blue-600/30 px-3 py-1 text-xs font-bold text-sky-300">
              {course.categoryName}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold leading-tight sm:text-4xl">{course.title}</h1>
            <p className="mt-3 text-base text-slate-300">{course.shortDescription}</p>

            <div className="mt-5 flex flex-wrap items-center gap-5 text-sm text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-bold text-amber-400">
                <Star className="h-4 w-4 fill-amber-400" />
                {Number(course.rating).toFixed(1)} ({course.reviewCount} đánh giá)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-sky-400" />
                {course.studentCount} học viên
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-sky-400" />
                {formatDuration(course.totalDurationMinutes)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Award className="h-4 w-4 text-emerald-400" />
                Trình độ: {course.level}
              </span>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <img
                src={course.instructorAvatar || '/images/avatars/inst-1.svg'}
                alt={course.instructorName}
                className="h-11 w-11 rounded-full object-cover ring-2 ring-blue-400"
              />
              <div>
                <div className="text-sm font-bold text-white">{course.instructorName}</div>
                <div className="text-xs text-slate-400">{course.instructorHeadline}</div>
              </div>
            </div>
          </div>

          {/* Purchase Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl lg:col-span-4">
            <img
              src={course.thumbnailUrl}
              alt={course.title}
              className="aspect-video w-full rounded-xl object-cover"
            />
            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-blue-800">{formatVnd(effectivePrice)}</span>
              {hasDiscount && (
                <span className="text-sm text-slate-400 line-through">{formatVnd(course.price)}</span>
              )}
            </div>

            {isEnrolled ? (
              <Link
                to={`/learn/${course.id}`}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow hover:bg-emerald-700"
              >
                <PlayCircle className="h-5 w-5" />
                Vào học ngay
              </Link>
            ) : (
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleAddToCart(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-3.5 text-sm font-bold text-white shadow hover:bg-orange-700"
                >
                  <Zap className="h-4 w-4" />
                  Mua ngay qua VNPay
                </button>
                <button
                  type="button"
                  onClick={() => handleAddToCart(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-700 py-3 text-sm font-bold text-blue-700 hover:bg-blue-50"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Thêm vào giỏ hàng
                </button>
              </div>
            )}

            <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Truy cập trọn đời sau khi thanh toán</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Hỏi đáp Q&amp;A trực tiếp với giảng viên</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Tham gia diễn đàn thảo luận khóa học</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Main Detail Tabs */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {[
            { id: 'curriculum', label: 'Nội dung chương trình học', icon: BookOpen },
            { id: 'reviews', label: `Đánh giá (${reviewsData.total})`, icon: Star },
            { id: 'qa', label: `Hỏi đáp Q&A (${questions.length})`, icon: HelpCircle },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                tab === t.id
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {tab === 'curriculum' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="text-lg font-extrabold text-slate-900">Mô tả chi tiết khóa học</h2>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {course.description}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="text-lg font-extrabold text-slate-900">Chương trình học &amp; Bài giảng</h2>
                  <div className="mt-4 space-y-4">
                    {curriculum.map((sec) => (
                      <div key={sec.id} className="overflow-hidden rounded-xl border border-slate-200">
                        <div className="bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900">
                          {sec.title}
                        </div>
                        <div className="divide-y divide-slate-100">
                          {sec.lessons.map((l) => (
                            <div key={l.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                              <div className="flex items-center gap-2.5">
                                {l.contentType === 'video' ? (
                                  <PlayCircle className="h-4 w-4 shrink-0 text-blue-700" />
                                ) : (
                                  <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                                )}
                                <span className="font-medium text-slate-800">{l.title}</span>
                              </div>
                              <div className="flex shrink-0 items-center gap-3">
                                <span className="text-xs text-slate-500">{l.durationMinutes} phút</span>
                                {l.isPreview ? (
                                  <button
                                    type="button"
                                    onClick={() => setPreviewLesson(l)}
                                    className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 hover:bg-blue-100"
                                  >
                                    Xem trước
                                  </button>
                                ) : isEnrolled ? (
                                  <Link to={`/learn/${course.id}`} className="text-xs font-bold text-emerald-700 hover:underline">
                                    Học ngay
                                  </Link>
                                ) : (
                                  <Lock className="h-4 w-4 text-slate-400" />
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'reviews' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex flex-wrap items-center gap-8">
                    <div className="text-center">
                      <div className="text-4xl font-extrabold text-amber-500">{reviewsData.average}</div>
                      <div className="mt-1 text-xs font-semibold text-slate-500">{reviewsData.total} đánh giá</div>
                    </div>
                    <div className="flex-1 space-y-1.5">
                      {reviewsData.breakdown.map((b) => (
                        <div key={b.star} className="flex items-center gap-3 text-xs">
                          <span className="w-12 font-semibold">{b.star} sao</span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full bg-amber-400"
                              style={{ width: `${reviewsData.total ? (b.count * 100) / reviewsData.total : 0}%` }}
                            />
                          </div>
                          <span className="w-6 text-right text-slate-500">{b.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {isEnrolled && (
                  <form onSubmit={handleReviewSubmit} className="rounded-2xl border border-slate-200 bg-white p-6">
                    <h3 className="text-base font-extrabold text-slate-900">Gửi đánh giá của bạn</h3>
                    <div className="mt-3 flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button key={s} type="button" onClick={() => setRating(s)} className="p-1">
                          <Star className={`h-6 w-6 ${s <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                        </button>
                      ))}
                    </div>
                    <textarea
                      required
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Chia sẻ cảm nhận của bạn về khóa học..."
                      className="mt-3 w-full rounded-xl border border-slate-200 p-3 text-sm"
                    />
                    <button
                      type="submit"
                      className="mt-3 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
                    >
                      Gửi đánh giá
                    </button>
                  </form>
                )}

                <div className="space-y-4">
                  {reviewsData.items.map((r) => (
                    <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <img src={r.studentAvatar || '/images/avatars/student-1.svg'} alt={r.studentName} className="h-10 w-10 rounded-full" />
                          <div>
                            <div className="text-sm font-bold text-slate-900">{r.studentName}</div>
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                              <span className="text-amber-500">{'★'.repeat(r.rating)}</span>
                              <span>{formatDate(r.createdAt)}</span>
                            </div>
                          </div>
                        </div>
                        {(user?.id === r.userId || user?.role === 'Admin') && (
                          <button type="button" onClick={() => handleDeleteReview(r.id)} className="text-slate-400 hover:text-red-600">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <p className="mt-3 text-sm text-slate-700">{r.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'qa' && (
              <div className="space-y-6">
                <form onSubmit={handleAskQuestion} className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h3 className="text-base font-extrabold text-slate-900">Đặt câu hỏi cho giảng viên</h3>
                  <input
                    required
                    value={qaTitle}
                    onChange={(e) => setQaTitle(e.target.value)}
                    placeholder="Tiêu đề câu hỏi..."
                    className="mt-3 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                  <textarea
                    required
                    rows={3}
                    value={qaContent}
                    onChange={(e) => setQaContent(e.target.value)}
                    placeholder="Mô tả chi tiết thắc mắc của bạn về nội dung khóa học..."
                    className="mt-3 w-full rounded-xl border border-slate-200 p-3 text-sm"
                  />
                  <button type="submit" className="mt-3 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800">
                    Gửi câu hỏi
                  </button>
                </form>

                <div className="space-y-4">
                  {questions.map((q) => (
                    <div key={q.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              q.isResolved ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {q.isResolved ? 'Đã trả lời' : 'Chờ giải đáp'}
                          </span>
                          <h4 className="mt-2 text-base font-bold text-slate-900">{q.title}</h4>
                          <p className="mt-1 text-sm text-slate-700">{q.content}</p>
                          <div className="mt-2 text-xs text-slate-500">
                            {q.authorName} • {formatDate(q.createdAt)}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 space-y-3 border-l-2 border-blue-200 pl-4">
                        {q.answers.map((a) => (
                          <div key={a.id} className={`rounded-xl p-3 text-sm ${a.isHelpful ? 'bg-emerald-50 ring-1 ring-emerald-200' : 'bg-slate-50'}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-slate-900">
                                {a.authorName}{' '}
                                <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[11px] text-blue-800">
                                  {a.authorRole}
                                </span>
                              </span>
                              <div className="flex items-center gap-2">
                                {a.isHelpful && (
                                  <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                                    ✓ Hữu ích nhất
                                  </span>
                                )}
                                {(user?.role === 'Admin' || user?.id === q.instructorUserId) && (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkHelpful(a.id)}
                                    className="text-xs font-semibold text-blue-700 hover:underline"
                                  >
                                    {a.isHelpful ? 'Bỏ đánh dấu' : 'Đánh dấu hữu ích'}
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="mt-1 text-slate-700">{a.content}</p>
                          </div>
                        ))}

                        {user && (
                          <div className="flex gap-2">
                            <input
                              value={answerDrafts[q.id] || ''}
                              onChange={(e) => setAnswerDrafts((p) => ({ ...p, [q.id]: e.target.value }))}
                              placeholder="Viết câu trả lời..."
                              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => handleAnswerSubmit(q.id)}
                              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                            >
                              Trả lời
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Instructor Card Sidebar */}
          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-extrabold text-slate-900">Thông tin giảng viên</h3>
              <div className="mt-4 flex items-center gap-3">
                <img src={course.instructorAvatar || '/images/avatars/inst-1.svg'} alt={course.instructorName} className="h-14 w-14 rounded-full" />
                <div>
                  <div className="font-bold text-slate-900">{course.instructorName}</div>
                  <div className="text-xs text-blue-700">{course.instructorHeadline}</div>
                </div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-slate-600">{course.instructorBio}</p>
              <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                <strong>Chuyên môn:</strong> {course.instructorExpertise}
                <br />
                <strong>Kinh nghiệm:</strong> {course.instructorExperienceYears} năm giảng dạy
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Preview Lesson Modal */}
      {previewLesson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-bold text-blue-700">HỌC THỬ MIỄN PHÍ</span>
                <h3 className="text-lg font-extrabold text-slate-900">{previewLesson.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewLesson(null)}
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700"
              >
                Đóng
              </button>
            </div>
            <div className="mt-4 rounded-xl bg-slate-900 p-6 text-white">
              <div className="flex items-center gap-2 text-sky-400">
                <PlayCircle className="h-6 w-6" />
                <span className="text-sm font-bold">Trình phát bài giảng xem trước ({previewLesson.durationMinutes} phút)</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">{previewLesson.articleContent}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
