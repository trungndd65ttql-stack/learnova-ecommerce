using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NtuLearningHub.Api.Models;
using NtuLearningHub.Api.Services;

namespace NtuLearningHub.Api.Controllers;

[ApiController]
public class CommunityController(DbService db) : ControllerBase
{
    private sealed class QuestionRow
    {
        public int id { get; set; }
        public int courseId { get; set; }
        public string courseTitle { get; set; } = "";
        public string courseSlug { get; set; } = "";
        public int? lessonId { get; set; }
        public string? lessonTitle { get; set; }
        public int userId { get; set; }
        public string authorName { get; set; } = "";
        public string? authorAvatar { get; set; }
        public string authorRole { get; set; } = "";
        public string title { get; set; } = "";
        public string content { get; set; } = "";
        public bool isResolved { get; set; }
        public DateTime createdAt { get; set; }
        public int instructorUserId { get; set; }
    }

    [HttpGet("api/forum/posts")]
    public async Task<IActionResult> GetPosts([FromQuery] int? courseId, [FromQuery] string? q, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        using var conn = db.CreateConnection();
        var isAdmin = User.GetUserRole() == "Admin";
        var where = new List<string>();
        if (!isAdmin) where.Add($"p.IsHidden = {db.False}");

        var p = new DynamicParameters();
        if (courseId.HasValue)
        {
            where.Add("p.CourseId = @CourseId");
            p.Add("CourseId", courseId.Value);
        }
        if (!string.IsNullOrWhiteSpace(q))
        {
            where.Add("(LOWER(p.Title) LIKE LOWER(@Search) OR LOWER(p.Content) LIKE LOWER(@Search))");
            p.Add("Search", $"%{q.Trim()}%");
        }

        var whereSql = where.Count > 0 ? "WHERE " + string.Join(" AND ", where) : "";
        var total = await conn.ExecuteScalarAsync<int>($"SELECT COUNT(*) FROM dbo.ForumPosts p {whereSql}", p);

        p.Add("Offset", (page - 1) * pageSize);
        p.Add("PageSize", pageSize);
        var paging = db.IsPostgres ? "LIMIT @PageSize OFFSET @Offset" : "OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY";

        var items = await conn.QueryAsync<dynamic>($@"
            SELECT p.Id AS ""id"", p.CourseId AS ""courseId"", c.Title AS ""courseTitle"", c.Slug AS ""courseSlug"",
                   p.UserId AS ""userId"", u.FullName AS ""authorName"", u.AvatarUrl AS ""authorAvatar"", r.Name AS ""authorRole"",
                   p.Title AS ""title"", p.Content AS ""content"", p.ViewCount AS ""viewCount"",
                   p.IsPinned AS ""isPinned"", p.IsHidden AS ""isHidden"", p.CreatedAt AS ""createdAt"", p.UpdatedAt AS ""updatedAt"",
                   (SELECT COUNT(*) FROM dbo.ForumComments fc WHERE fc.PostId = p.Id AND fc.IsHidden = {db.False}) AS ""commentCount""
            FROM dbo.ForumPosts p
            JOIN dbo.Users u ON p.UserId = u.Id
            JOIN dbo.Roles r ON u.RoleId = r.Id
            LEFT JOIN dbo.Courses c ON p.CourseId = c.Id
            {whereSql}
            ORDER BY p.IsPinned DESC, p.CreatedAt DESC
            {paging};", p);

        return Ok(new { items, total, page, totalPages = (int)Math.Ceiling(total / (double)pageSize) });
    }

    [HttpGet("api/forum/posts/{id:int}")]
    public async Task<IActionResult> GetPostDetail(int id)
    {
        using var conn = db.CreateConnection();
        var isAdmin = User.GetUserRole() == "Admin";
        var post = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT p.Id AS ""id"", p.CourseId AS ""courseId"", c.Title AS ""courseTitle"", c.Slug AS ""courseSlug"",
                   p.UserId AS ""userId"", u.FullName AS ""authorName"", u.AvatarUrl AS ""authorAvatar"", r.Name AS ""authorRole"",
                   p.Title AS ""title"", p.Content AS ""content"", p.ViewCount AS ""viewCount"",
                   p.IsPinned AS ""isPinned"", p.IsHidden AS ""isHidden"", p.CreatedAt AS ""createdAt"", p.UpdatedAt AS ""updatedAt""
            FROM dbo.ForumPosts p
            JOIN dbo.Users u ON p.UserId = u.Id
            JOIN dbo.Roles r ON u.RoleId = r.Id
            LEFT JOIN dbo.Courses c ON p.CourseId = c.Id
            WHERE p.Id = @Id;", new { Id = id });

        if (post is null || ((bool)post.isHidden && !isAdmin))
            return NotFound(new { message = "Không tìm thấy bài viết." });

        await conn.ExecuteAsync("UPDATE dbo.ForumPosts SET ViewCount = ViewCount + 1 WHERE Id = @Id", new { Id = id });

        var comments = await conn.QueryAsync<dynamic>($@"
            SELECT fc.Id AS ""id"", fc.PostId AS ""postId"", fc.UserId AS ""userId"", fc.ParentCommentId AS ""parentCommentId"",
                   fc.Content AS ""content"", fc.IsHidden AS ""isHidden"", fc.CreatedAt AS ""createdAt"",
                   u.FullName AS ""authorName"", u.AvatarUrl AS ""authorAvatar"", r.Name AS ""authorRole""
            FROM dbo.ForumComments fc
            JOIN dbo.Users u ON fc.UserId = u.Id
            JOIN dbo.Roles r ON u.RoleId = r.Id
            WHERE fc.PostId = @PostId AND (@IsAdmin = 1 OR fc.IsHidden = {db.False})
            ORDER BY fc.CreatedAt ASC;",
            new { PostId = id, IsAdmin = isAdmin ? 1 : 0 });

        return Ok(new { post, comments });
    }

    [Authorize]
    [HttpPost("api/forum/posts")]
    public async Task<IActionResult> CreatePost([FromBody] CreatePostRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Title) || string.IsNullOrWhiteSpace(req.Content))
            return BadRequest(new { message = "Vui lòng nhập tiêu đề và nội dung bài viết." });

        var userId = User.GetUserId()!.Value;
        using var conn = db.CreateConnection();
        var id = await db.InsertIdAsync(
            conn,
            "INSERT INTO dbo.ForumPosts (CourseId, UserId, Title, Content)",
            "VALUES (@CourseId, @UserId, @Title, @Content)",
            new { req.CourseId, UserId = userId, Title = req.Title.Trim(), Content = req.Content.Trim() });

        return Ok(new { id, message = "Đăng bài thảo luận thành công." });
    }

    [Authorize]
    [HttpPut("api/forum/posts/{id:int}")]
    public async Task<IActionResult> UpdatePost(int id, [FromBody] UpdatePostRequest req)
    {
        var userId = User.GetUserId()!.Value;
        var isAdmin = User.GetUserRole() == "Admin";
        using var conn = db.CreateConnection();

        var ownerId = await conn.ExecuteScalarAsync<int?>("SELECT UserId FROM dbo.ForumPosts WHERE Id = @Id", new { Id = id });
        if (ownerId is null) return NotFound();
        if (ownerId != userId && !isAdmin) return Forbid();

        await conn.ExecuteAsync(
            $"UPDATE dbo.ForumPosts SET Title = @Title, Content = @Content, UpdatedAt = {db.UtcNow} WHERE Id = @Id;",
            new { Id = id, Title = req.Title.Trim(), Content = req.Content.Trim() });

        return Ok(new { message = "Cập nhật bài viết thành công." });
    }

    [Authorize]
    [HttpDelete("api/forum/posts/{id:int}")]
    public async Task<IActionResult> DeletePost(int id)
    {
        var userId = User.GetUserId()!.Value;
        var isAdmin = User.GetUserRole() == "Admin";
        using var conn = db.CreateConnection();

        var ownerId = await conn.ExecuteScalarAsync<int?>("SELECT UserId FROM dbo.ForumPosts WHERE Id = @Id", new { Id = id });
        if (ownerId is null) return NotFound();
        if (ownerId != userId && !isAdmin) return Forbid();

        await conn.ExecuteAsync("DELETE FROM dbo.ForumPosts WHERE Id = @Id", new { Id = id });
        return Ok(new { message = "Đã xóa bài viết." });
    }

    [Authorize]
    [HttpPost("api/forum/posts/{postId:int}/comments")]
    public async Task<IActionResult> AddComment(int postId, [FromBody] CreateCommentRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Content))
            return BadRequest(new { message = "Nội dung bình luận không được để trống." });

        var userId = User.GetUserId()!.Value;
        using var conn = db.CreateConnection();
        var post = await conn.QueryFirstOrDefaultAsync<dynamic>(@"SELECT Id AS ""id"", UserId AS ""userId"", Title AS ""title"" FROM dbo.ForumPosts WHERE Id = @Id", new { Id = postId });
        if (post is null) return NotFound();

        var id = await db.InsertIdAsync(
            conn,
            "INSERT INTO dbo.ForumComments (PostId, UserId, ParentCommentId, Content)",
            "VALUES (@PostId, @UserId, @ParentCommentId, @Content)",
            new { PostId = postId, UserId = userId, req.ParentCommentId, Content = req.Content.Trim() });

        if ((int)post.userId != userId)
        {
            await conn.ExecuteAsync(@"
                INSERT INTO dbo.Notifications (UserId, Title, Message, Link)
                VALUES (@TargetUser, @NotifTitle, @Msg, @Link);",
                new
                {
                    TargetUser = (int)post.userId,
                    NotifTitle = "Phản hồi mới trên diễn đàn",
                    Msg = $"Có bình luận mới trong bài viết \"{(string)post.title}\".",
                    Link = $"/forum?postId={postId}"
                });
        }

        return Ok(new { id, message = "Đã gửi bình luận." });
    }

    [HttpGet("api/qa/questions")]
    public async Task<IActionResult> GetQuestions([FromQuery] int? courseId, [FromQuery] string? status, [FromQuery] string? q)
    {
        using var conn = db.CreateConnection();
        var where = new List<string>();
        var p = new DynamicParameters();

        if (courseId.HasValue)
        {
            where.Add("q.CourseId = @CourseId");
            p.Add("CourseId", courseId.Value);
        }
        if (status == "resolved") where.Add($"q.IsResolved = {db.True}");
        else if (status == "unresolved") where.Add($"q.IsResolved = {db.False}");

        if (!string.IsNullOrWhiteSpace(q))
        {
            where.Add("(LOWER(q.Title) LIKE LOWER(@Search) OR LOWER(q.Content) LIKE LOWER(@Search))");
            p.Add("Search", $"%{q.Trim()}%");
        }

        var whereSql = where.Count > 0 ? "WHERE " + string.Join(" AND ", where) : "";
        var questions = (await conn.QueryAsync<QuestionRow>($@"
            SELECT q.Id AS id, q.CourseId AS courseId, c.Title AS courseTitle, c.Slug AS courseSlug,
                   q.LessonId AS lessonId, l.Title AS lessonTitle,
                   q.UserId AS userId, u.FullName AS authorName, u.AvatarUrl AS authorAvatar, r.Name AS authorRole,
                   q.Title AS title, q.Content AS content, q.IsResolved AS isResolved, q.CreatedAt AS createdAt,
                   i.UserId AS instructorUserId
            FROM dbo.Questions q
            JOIN dbo.Courses c ON q.CourseId = c.Id
            JOIN dbo.Instructors i ON c.InstructorId = i.Id
            JOIN dbo.Users u ON q.UserId = u.Id
            JOIN dbo.Roles r ON u.RoleId = r.Id
            LEFT JOIN dbo.Lessons l ON q.LessonId = l.Id
            {whereSql}
            ORDER BY q.IsResolved ASC, q.CreatedAt DESC;", p)).ToList();

        var qids = questions.Select(x => x.id).ToArray();
        var answers = qids.Length == 0
            ? new List<dynamic>()
            : (await conn.QueryAsync<dynamic>($@"
                SELECT a.Id AS ""id"", a.QuestionId AS ""questionId"", a.UserId AS ""userId"", a.Content AS ""content"",
                       a.IsHelpful AS ""isHelpful"", a.CreatedAt AS ""createdAt"",
                       u.FullName AS ""authorName"", u.AvatarUrl AS ""authorAvatar"", r.Name AS ""authorRole""
                FROM dbo.Answers a
                JOIN dbo.Users u ON a.UserId = u.Id
                JOIN dbo.Roles r ON u.RoleId = r.Id
                WHERE {db.InArray("a.QuestionId", "Ids")}
                ORDER BY a.IsHelpful DESC, a.CreatedAt ASC;", new { Ids = qids })).ToList();

        var result = questions.Select(qu => new
        {
            qu.id,
            qu.courseId,
            qu.courseTitle,
            qu.courseSlug,
            qu.lessonId,
            qu.lessonTitle,
            qu.userId,
            qu.authorName,
            qu.authorAvatar,
            qu.authorRole,
            qu.title,
            qu.content,
            qu.isResolved,
            qu.createdAt,
            qu.instructorUserId,
            answers = answers.Where(a => (int)a.questionId == qu.id).ToList()
        });

        return Ok(result);
    }

    [Authorize]
    [HttpPost("api/qa/questions")]
    public async Task<IActionResult> CreateQuestion([FromBody] CreateQuestionRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Title) || string.IsNullOrWhiteSpace(req.Content))
            return BadRequest(new { message = "Vui lòng nhập tiêu đề và nội dung câu hỏi." });

        var userId = User.GetUserId()!.Value;
        using var conn = db.CreateConnection();
        var course = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT c.Id AS ""id"", c.Title AS ""title"", c.Slug AS ""slug"", i.UserId AS ""instructorUserId""
            FROM dbo.Courses c JOIN dbo.Instructors i ON c.InstructorId = i.Id
            WHERE c.Id = @CourseId;", new { req.CourseId });
        if (course is null) return NotFound(new { message = "Không tìm thấy khóa học." });

        var qid = await db.InsertIdAsync(
            conn,
            "INSERT INTO dbo.Questions (CourseId, LessonId, UserId, Title, Content)",
            "VALUES (@CourseId, @LessonId, @UserId, @Title, @Content)",
            new { req.CourseId, req.LessonId, UserId = userId, Title = req.Title.Trim(), Content = req.Content.Trim() });

        if ((int)course.instructorUserId != userId)
        {
            await conn.ExecuteAsync(@"
                INSERT INTO dbo.Notifications (UserId, Title, Message, Link)
                VALUES (@TargetUser, @Title, @Msg, @Link);",
                new
                {
                    TargetUser = (int)course.instructorUserId,
                    Title = "Câu hỏi Q&A mới từ học viên",
                    Msg = $"Khóa học \"{(string)course.title}\" có câu hỏi mới: {req.Title.Trim()}",
                    Link = $"/courses/{(string)course.slug}?tab=qa"
                });
        }

        return Ok(new { id = qid, message = "Đã gửi câu hỏi thành công." });
    }

    [Authorize]
    [HttpPost("api/qa/questions/{questionId:int}/answers")]
    public async Task<IActionResult> AnswerQuestion(int questionId, [FromBody] CreateAnswerRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Content))
            return BadRequest(new { message = "Vui lòng nhập nội dung trả lời." });

        var userId = User.GetUserId()!.Value;
        var role = User.GetUserRole();
        using var conn = db.CreateConnection();

        var q = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT q.Id AS ""id"", q.UserId AS ""userId"", q.Title AS ""title"", c.Slug AS ""slug"", i.UserId AS ""instructorUserId""
            FROM dbo.Questions q
            JOIN dbo.Courses c ON q.CourseId = c.Id
            JOIN dbo.Instructors i ON c.InstructorId = i.Id
            WHERE q.Id = @Id;", new { Id = questionId });
        if (q is null) return NotFound();

        var aid = await db.InsertIdAsync(
            conn,
            "INSERT INTO dbo.Answers (QuestionId, UserId, Content)",
            "VALUES (@QuestionId, @UserId, @Content)",
            new { QuestionId = questionId, UserId = userId, Content = req.Content.Trim() });

        if (role == "Instructor" || role == "Admin" || userId == (int)q.instructorUserId)
            await conn.ExecuteAsync($"UPDATE dbo.Questions SET IsResolved = {db.True} WHERE Id = @Id;", new { Id = questionId });

        if ((int)q.userId != userId)
        {
            await conn.ExecuteAsync(@"
                INSERT INTO dbo.Notifications (UserId, Title, Message, Link)
                VALUES (@TargetUser, @Title, @Msg, @Link);",
                new
                {
                    TargetUser = (int)q.userId,
                    Title = "Câu hỏi của bạn đã được trả lời",
                    Msg = $"Câu hỏi \"{(string)q.title}\" vừa nhận được câu trả lời mới.",
                    Link = $"/courses/{(string)q.slug}?tab=qa"
                });
        }

        return Ok(new { id = aid, message = "Đã gửi câu trả lời." });
    }

    [Authorize(Roles = "Instructor,Admin")]
    [HttpPost("api/qa/answers/{answerId:int}/helpful")]
    public async Task<IActionResult> MarkAnswerHelpful(int answerId)
    {
        var userId = User.GetUserId()!.Value;
        var role = User.GetUserRole();
        using var conn = db.CreateConnection();

        var info = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT a.Id AS ""id"", a.QuestionId AS ""questionId"", i.UserId AS ""instructorUserId""
            FROM dbo.Answers a
            JOIN dbo.Questions q ON a.QuestionId = q.Id
            JOIN dbo.Courses c ON q.CourseId = c.Id
            JOIN dbo.Instructors i ON c.InstructorId = i.Id
            WHERE a.Id = @Id;", new { Id = answerId });

        if (info is null) return NotFound();
        if (role != "Admin" && (int)info.instructorUserId != userId)
            return Forbid();

        await conn.ExecuteAsync($"UPDATE dbo.Answers SET IsHelpful = CASE WHEN IsHelpful = {db.True} THEN {db.False} ELSE {db.True} END WHERE Id = @Id;", new { Id = answerId });
        await conn.ExecuteAsync($"UPDATE dbo.Questions SET IsResolved = {db.True} WHERE Id = @QId;", new { QId = (int)info.questionId });

        return Ok(new { message = "Đã cập nhật trạng thái câu trả lời hữu ích." });
    }

    [HttpGet("api/courses/{courseId:int}/reviews")]
    public async Task<IActionResult> GetReviews(int courseId)
    {
        using var conn = db.CreateConnection();
        var reviews = (await conn.QueryAsync<dynamic>($@"
            SELECT r.Id AS ""id"", r.CourseId AS ""courseId"", r.UserId AS ""userId"", r.Rating AS ""rating"",
                   r.Comment AS ""comment"", r.CreatedAt AS ""createdAt"", r.UpdatedAt AS ""updatedAt"",
                   u.FullName AS ""studentName"", u.AvatarUrl AS ""studentAvatar""
            FROM dbo.Reviews r
            JOIN dbo.Users u ON r.UserId = u.Id
            WHERE r.CourseId = @CourseId AND r.IsHidden = {db.False}
            ORDER BY r.CreatedAt DESC;", new { CourseId = courseId })).ToList();

        var breakdown = Enumerable.Range(1, 5).Reverse().Select(star => new
        {
            star,
            count = reviews.Count(r => (int)r.rating == star)
        });

        var avg = reviews.Count > 0 ? Math.Round(reviews.Average(r => (int)r.rating), 1) : 4.8;
        return Ok(new { average = avg, total = reviews.Count, breakdown, items = reviews });
    }

    [Authorize]
    [HttpPost("api/courses/{courseId:int}/reviews")]
    public async Task<IActionResult> UpsertReview(int courseId, [FromBody] UpsertReviewRequest req)
    {
        if (req.Rating < 1 || req.Rating > 5 || string.IsNullOrWhiteSpace(req.Comment))
            return BadRequest(new { message = "Vui lòng chọn số sao (1-5) và nhập nhận xét." });

        var userId = User.GetUserId()!.Value;
        using var conn = db.CreateConnection();

        var enrolled = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(*) FROM dbo.Enrollments WHERE UserId = @UserId AND CourseId = @CourseId",
            new { UserId = userId, CourseId = courseId }) > 0;
        if (!enrolled)
            return StatusCode(403, new { message = "Chỉ học viên đã mua khóa học mới được phép đánh giá." });

        var existingId = await conn.ExecuteScalarAsync<int?>(
            "SELECT Id FROM dbo.Reviews WHERE UserId = @UserId AND CourseId = @CourseId",
            new { UserId = userId, CourseId = courseId });

        if (existingId.HasValue)
        {
            await conn.ExecuteAsync($@"
                UPDATE dbo.Reviews SET Rating = @Rating, Comment = @Comment, UpdatedAt = {db.UtcNow}
                WHERE Id = @Id;", new { Id = existingId.Value, req.Rating, Comment = req.Comment.Trim() });
            return Ok(new { message = "Đã cập nhật đánh giá của bạn." });
        }

        await conn.ExecuteAsync(@"
            INSERT INTO dbo.Reviews (CourseId, UserId, Rating, Comment)
            VALUES (@CourseId, @UserId, @Rating, @Comment);",
            new { CourseId = courseId, UserId = userId, req.Rating, Comment = req.Comment.Trim() });
        return Ok(new { message = "Cảm ơn bạn đã gửi đánh giá khóa học!" });
    }

    [Authorize]
    [HttpDelete("api/reviews/{reviewId:int}")]
    public async Task<IActionResult> DeleteReview(int reviewId)
    {
        var userId = User.GetUserId()!.Value;
        var isAdmin = User.GetUserRole() == "Admin";
        using var conn = db.CreateConnection();
        var ownerId = await conn.ExecuteScalarAsync<int?>("SELECT UserId FROM dbo.Reviews WHERE Id = @Id", new { Id = reviewId });
        if (ownerId is null) return NotFound();
        if (ownerId != userId && !isAdmin) return Forbid();

        await conn.ExecuteAsync("DELETE FROM dbo.Reviews WHERE Id = @Id", new { Id = reviewId });
        return Ok(new { message = "Đã xóa đánh giá." });
    }

    [Authorize]
    [HttpGet("api/notifications")]
    public async Task<IActionResult> GetNotifications()
    {
        var userId = User.GetUserId()!.Value;
        using var conn = db.CreateConnection();
        var items = (await conn.QueryAsync<dynamic>($@"
            SELECT Id AS ""id"", Title AS ""title"", Message AS ""message"", Link AS ""link"", IsRead AS ""isRead"", CreatedAt AS ""createdAt""
            FROM dbo.Notifications WHERE UserId = @UserId ORDER BY CreatedAt DESC {db.Limit(20)};", new { UserId = userId })).ToList();
        return Ok(new { unreadCount = items.Count(x => !(bool)x.isRead), items });
    }

    [Authorize]
    [HttpPost("api/notifications/read-all")]
    public async Task<IActionResult> MarkAllRead()
    {
        var userId = User.GetUserId()!.Value;
        using var conn = db.CreateConnection();
        await conn.ExecuteAsync($"UPDATE dbo.Notifications SET IsRead = {db.True} WHERE UserId = @UserId;", new { UserId = userId });
        return Ok();
    }
}
