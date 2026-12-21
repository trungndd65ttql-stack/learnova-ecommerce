import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, HelpCircle, MessageSquare, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { apiFetch, formatDate } from '../api';
import { useAuth } from '../context/AuthContext';

export function ForumPage() {
  const { user, showToast } = useAuth();
  const [searchParams] = useSearchParams();
  const [postsData, setPostsData] = useState({ items: [], total: 0 });
  const [courses, setCourses] = useState([]);
  const [filterCourse, setFilterCourse] = useState('');
  const [search, setSearch] = useState('');
  const [selectedPost, setSelectedPost] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ courseId: '', title: '', content: '' });
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState(null);

  const loadPosts = () => {
    const qs = new URLSearchParams();
    if (filterCourse) qs.set('courseId', filterCourse);
    if (search) qs.set('q', search);
    apiFetch(`/forum/posts?${qs.toString()}`).then(setPostsData).catch(() => {});
  };

  const openPost = (id) => {
    apiFetch(`/forum/posts/${id}`).then(setSelectedPost).catch(() => {});
  };

  useEffect(() => {
    apiFetch('/courses?pageSize=50').then((r) => setCourses(r.items || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadPosts();
  }, [filterCourse]);

  useEffect(() => {
    const pid = searchParams.get('postId');
    if (pid) openPost(pid);
  }, [searchParams]);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/forum/posts', {
        method: 'POST',
        body: JSON.stringify({
          courseId: form.courseId ? Number(form.courseId) : null,
          title: form.title,
          content: form.content,
        }),
      });
      setForm({ courseId: '', title: '', content: '' });
      setShowCreate(false);
      showToast('Đã đăng bài thảo luận!');
      loadPosts();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeletePost = async (id) => {
    await apiFetch(`/forum/posts/${id}`, { method: 'DELETE' });
    setSelectedPost(null);
    showToast('Đã xóa bài viết.');
    loadPosts();
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!selectedPost) return;
    try {
      await apiFetch(`/forum/posts/${selectedPost.post.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: commentText, parentCommentId: replyTo }),
      });
      setCommentText('');
      setReplyTo(null);
      openPost(selectedPost.post.id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const rootComments = selectedPost?.comments.filter((c) => !c.parentCommentId) || [];
  const repliesOf = (id) => selectedPost?.comments.filter((c) => c.parentCommentId === id) || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            <MessageSquare className="h-7 w-7 text-blue-700" /> Diễn đàn thảo luận cộng đồng
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Chia sẻ kinh nghiệm học tập, thảo luận chủ đề theo từng khóa học và kết nối cùng giảng viên
          </p>
        </div>
        {user && (
          <button
            type="button"
            onClick={() => setShowCreate(!showCreate)}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" /> Tạo bài viết mới
          </button>
        )}
      </div>

      {showCreate && (
        <form onSubmit={handleCreatePost} className="mt-6 space-y-3 rounded-2xl border border-blue-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-extrabold text-slate-900">Đăng bài thảo luận mới</h2>
          <select
            value={form.courseId}
            onChange={(e) => setForm({ ...form, courseId: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Thảo luận chung toàn hệ thống</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Tiêu đề bài viết..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
          <textarea
            required
            rows={4}
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder="Nội dung chia sẻ hoặc vấn đề cần thảo luận..."
            className="w-full rounded-xl border border-slate-300 p-3 text-sm"
          />
          <div className="flex gap-2">
            <button type="submit" className="rounded-xl bg-blue-700 px-5 py-2 text-sm font-bold text-white">Đăng bài</button>
            <button type="button" onClick={() => setShowCreate(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm">Hủy</button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="mt-6 flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadPosts()}
            placeholder="Tìm kiếm bài viết diễn đàn..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={filterCourse}
          onChange={(e) => setFilterCourse(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
        >
          <option value="">Tất cả chủ đề khóa học</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>
        <button type="button" onClick={loadPosts} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">
          Lọc
        </button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Posts List */}
        <div className="space-y-3 lg:col-span-5">
          {postsData.items.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => openPost(p.id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                selectedPost?.post.id === p.id
                  ? 'border-blue-600 bg-blue-50/50 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-blue-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-blue-700">{p.courseTitle || 'Thảo luận chung'}</span>
                {p.isPinned && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 font-bold text-orange-700">
                    <Pin className="h-3 w-3" /> Ghim
                  </span>
                )}
              </div>
              <h3 className="mt-1.5 line-clamp-2 text-sm font-extrabold text-slate-900">{p.title}</h3>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span>{p.authorName} ({p.authorRole})</span>
                <span className="inline-flex items-center gap-3">
                  <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {p.viewCount}</span>
                  <span className="inline-flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" /> {p.commentCount}</span>
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Selected Post Detail */}
        <div className="lg:col-span-7">
          {!selectedPost ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
              Chọn một bài viết bên trái để xem nội dung chi tiết và bình luận.
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold text-blue-700">
                    {selectedPost.post.courseTitle || 'Thảo luận chung'}
                  </span>
                  <h2 className="mt-1 text-xl font-extrabold text-slate-900">{selectedPost.post.title}</h2>
                  <div className="mt-2 text-xs text-slate-500">
                    Đăng bởi <strong>{selectedPost.post.authorName}</strong> ({selectedPost.post.authorRole}) • {formatDate(selectedPost.post.createdAt)}
                  </div>
                </div>
                {(user?.id === selectedPost.post.userId || user?.role === 'Admin') && (
                  <button
                    type="button"
                    onClick={() => handleDeletePost(selectedPost.post.id)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Xóa bài viết"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                {selectedPost.post.content}
              </p>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Bình luận ({selectedPost.comments.length})
                </h3>

                <div className="mt-4 space-y-3">
                  {rootComments.map((c) => (
                    <div key={c.id} className="rounded-xl bg-slate-50 p-3.5 text-sm">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900">
                          {c.authorName}{' '}
                          <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] text-blue-800">{c.authorRole}</span>
                        </span>
                        <span className="text-slate-400">{formatDate(c.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-slate-700">{c.content}</p>
                      {user && (
                        <button
                          type="button"
                          onClick={() => setReplyTo(c.id)}
                          className="mt-1 text-xs font-semibold text-blue-700 hover:underline"
                        >
                          Trả lời
                        </button>
                      )}

                      {repliesOf(c.id).map((rep) => (
                        <div key={rep.id} className="mt-2.5 ml-4 border-l-2 border-blue-200 pl-3 text-xs">
                          <span className="font-bold text-slate-900">{rep.authorName} ({rep.authorRole}): </span>
                          <span className="text-slate-700">{rep.content}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>

                {user ? (
                  <form onSubmit={handleComment} className="mt-4 space-y-2">
                    {replyTo && (
                      <div className="flex items-center justify-between rounded-lg bg-blue-50 px-3 py-1 text-xs text-blue-800">
                        <span>Đang trả lời bình luận #{replyTo}</span>
                        <button type="button" onClick={() => setReplyTo(null)} className="font-bold">Hủy</button>
                      </div>
                    )}
                    <div className="flex gap-2">
                      <input
                        required
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Viết bình luận của bạn..."
                        className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                      <button type="submit" className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-bold text-white">
                        Gửi
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="mt-4 text-xs text-slate-500">
                    <Link to="/login" className="font-bold text-blue-700 underline">Đăng nhập</Link> để tham gia bình luận.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function QaPage() {
  const { user, showToast } = useAuth();
  const [courses, setCourses] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [status, setStatus] = useState('');
  const [newQ, setNewQ] = useState({ courseId: '', title: '', content: '' });
  const [drafts, setDrafts] = useState({});

  const loadQuestions = () => {
    const qs = new URLSearchParams();
    if (courseId) qs.set('courseId', courseId);
    if (status) qs.set('status', status);
    apiFetch(`/qa/questions?${qs.toString()}`).then(setQuestions).catch(() => {});
  };

  useEffect(() => {
    apiFetch('/courses?pageSize=50').then((r) => {
      const list = r.items || [];
      setCourses(list);
      if (list.length > 0) setNewQ((prev) => ({ ...prev, courseId: String(list[0].id) }));
    });
  }, []);

  useEffect(() => {
    loadQuestions();
  }, [courseId, status]);

  const handleAsk = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/qa/questions', {
        method: 'POST',
        body: JSON.stringify({ courseId: Number(newQ.courseId), title: newQ.title, content: newQ.content }),
      });
      setNewQ((p) => ({ ...p, title: '', content: '' }));
      showToast('Đã gửi câu hỏi tới giảng viên!');
      loadQuestions();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAnswer = async (qid) => {
    const content = drafts[qid];
    if (!content?.trim()) return;
    try {
      await apiFetch(`/qa/questions/${qid}/answers`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      setDrafts((p) => ({ ...p, [qid]: '' }));
      showToast('Đã trả lời câu hỏi!');
      loadQuestions();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleHelpful = async (aid) => {
    try {
      await apiFetch(`/qa/answers/${aid}/helpful`, { method: 'POST' });
      loadQuestions();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
        <HelpCircle className="h-7 w-7 text-blue-700" /> Hỏi đáp theo Khóa học (Q&amp;A)
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Đặt câu hỏi chuyên môn theo từng khóa học và nhận giải đáp trực tiếp từ giảng viên phụ trách
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <form onSubmit={handleAsk} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-extrabold text-slate-900">Đặt câu hỏi mới</h2>
            <select
              value={newQ.courseId}
              onChange={(e) => setNewQ({ ...newQ, courseId: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
            <input
              required
              value={newQ.title}
              onChange={(e) => setNewQ({ ...newQ, title: e.target.value })}
              placeholder="Tóm tắt câu hỏi..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              required
              rows={4}
              value={newQ.content}
              onChange={(e) => setNewQ({ ...newQ, content: e.target.value })}
              placeholder="Mô tả chi tiết câu hỏi của bạn..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
            {user ? (
              <button type="submit" className="w-full rounded-xl bg-blue-700 py-2.5 text-sm font-bold text-white hover:bg-blue-800">
                Gửi câu hỏi
              </button>
            ) : (
              <Link to="/login" className="block w-full rounded-xl bg-slate-900 py-2.5 text-center text-sm font-bold text-white">
                Đăng nhập để đặt câu hỏi
              </Link>
            )}
          </form>
        </div>

        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Tất cả khóa học</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="unresolved">Chưa trả lời</option>
              <option value="resolved">Đã trả lời</option>
            </select>
          </div>

          {questions.map((q) => (
            <div key={q.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link to={`/courses/${q.courseSlug}`} className="text-xs font-bold text-blue-700 hover:underline">
                  {q.courseTitle}
                </Link>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${q.isResolved ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                  {q.isResolved ? 'Đã trả lời' : 'Chờ trả lời'}
                </span>
              </div>
              <h3 className="mt-2 text-base font-extrabold text-slate-900">{q.title}</h3>
              <p className="mt-1 text-sm text-slate-700">{q.content}</p>
              <div className="mt-2 text-xs text-slate-500">Hỏi bởi {q.authorName} • {formatDate(q.createdAt)}</div>

              <div className="mt-4 space-y-2.5 border-l-2 border-blue-200 pl-4">
                {q.answers.map((a) => (
                  <div key={a.id} className={`rounded-xl p-3 text-sm ${a.isHelpful ? 'bg-emerald-50 ring-1 ring-emerald-200' : 'bg-slate-50'}`}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">{a.authorName} ({a.authorRole})</span>
                      <div className="flex items-center gap-2">
                        {a.isHelpful && <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">✓ Hữu ích</span>}
                        {(user?.role === 'Admin' || user?.id === q.instructorUserId) && (
                          <button type="button" onClick={() => toggleHelpful(a.id)} className="font-semibold text-blue-700 hover:underline">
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
                      value={drafts[q.id] || ''}
                      onChange={(e) => setDrafts((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder="Nhập câu trả lời..."
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <button type="button" onClick={() => handleAnswer(q.id)} className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white">
                      Trả lời
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
