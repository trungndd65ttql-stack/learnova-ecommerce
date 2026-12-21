using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NtuLearningHub.Api.Models;
using NtuLearningHub.Api.Services;

namespace NtuLearningHub.Api.Controllers;

[ApiController]
[Authorize(Roles = "Instructor,Admin")]
[Route("api/instructor")]
public class InstructorController(DbService db) : ControllerBase
{
    private async Task<int?> ResolveInstructorIdAsync(System.Data.IDbConnection conn, int? requestedInstructorId = null)
    {
        var role = User.GetUserRole();
        if (role == "Admin" && requestedInstructorId.HasValue)
            return requestedInstructorId.Value;

        var claimInstId = User.GetInstructorId();
        if (claimInstId.HasValue) return claimInstId.Value;

        var userId = User.GetUserId()!.Value;
        return await conn.ExecuteScalarAsync<int?>("SELECT Id FROM dbo.Instructors WHERE UserId = @UserId", new { UserId = userId });
    }

    private async Task<bool> CanEditCourseAsync(System.Data.IDbConnection conn, int courseId)
    {
        if (User.GetUserRole() == "Admin") return true;
        var instId = await ResolveInstructorIdAsync(conn);
        if (!instId.HasValue) return false;
        var owner = await conn.ExecuteScalarAsync<int?>("SELECT InstructorId FROM dbo.Courses WHERE Id = @Id", new { Id = courseId });
        return owner == instId.Value;
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard()
    {
        using var conn = db.CreateConnection();
        var instId = await ResolveInstructorIdAsync(conn);
        if (!instId.HasValue) return BadRequest(new { message = "Tài khoản chưa có hồ sơ giảng viên." });

        var profile = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT i.Id AS ""id"", u.FullName AS ""fullName"", u.Email AS ""email"", u.AvatarUrl AS ""avatarUrl"",
                   i.Headline AS ""headline"", i.Expertise AS ""expertise"", i.ExperienceYears AS ""experienceYears"", i.Bio AS ""bio""
            FROM dbo.Instructors i JOIN dbo.Users u ON i.UserId = u.Id
            WHERE i.Id = @InstId;", new { InstId = instId.Value });

        var summary = await conn.QueryFirstAsync<dynamic>($@"
            SELECT (SELECT COUNT(*) FROM dbo.Courses WHERE InstructorId = @InstId) AS ""totalCourses"",
                   (SELECT COUNT(DISTINCT e.UserId) FROM dbo.Enrollments e JOIN dbo.Courses c ON e.CourseId = c.Id WHERE c.InstructorId = @InstId) AS ""totalStudents"",
                   COALESCE((SELECT SUM(od.UnitPrice) FROM dbo.OrderDetails od JOIN dbo.Orders o ON od.OrderId = o.Id JOIN dbo.Courses c ON od.CourseId = c.Id WHERE c.InstructorId = @InstId AND o.Status = 'Paid'), 0) AS ""totalRevenue"",
                   COALESCE((SELECT AVG(CAST(r.Rating AS {db.FloatType})) FROM dbo.Reviews r JOIN dbo.Courses c ON r.CourseId = c.Id WHERE c.InstructorId = @InstId AND r.IsHidden = {db.False}), 4.8) AS ""avgRating"",
                   (SELECT COUNT(*) FROM dbo.Questions q JOIN dbo.Courses c ON q.CourseId = c.Id WHERE c.InstructorId = @InstId AND q.IsResolved = {db.False}) AS ""unresolvedQuestions"";",
            new { InstId = instId.Value });

        var courses = await conn.QueryAsync<dynamic>($@"
            SELECT c.Id AS ""id"", c.Title AS ""title"", c.Slug AS ""slug"", c.CategoryId AS ""categoryId"", cat.Name AS ""categoryName"",
                   c.ThumbnailUrl AS ""thumbnailUrl"", c.Price AS ""price"", c.DiscountPrice AS ""discountPrice"",
                   c.Level AS ""level"", c.Status AS ""status"", c.TotalDurationMinutes AS ""totalDurationMinutes"",
                   c.ShortDescription AS ""shortDescription"", c.Description AS ""description"",
                   c.IsFeatured AS ""isFeatured"", c.IsBestseller AS ""isBestseller"",
                   (SELECT COUNT(*) FROM dbo.Enrollments e WHERE e.CourseId = c.Id) AS ""studentCount"",
                   COALESCE((SELECT SUM(od.UnitPrice) FROM dbo.OrderDetails od JOIN dbo.Orders o ON od.OrderId = o.Id WHERE od.CourseId = c.Id AND o.Status = 'Paid'), 0) AS ""revenue"",
                   COALESCE((SELECT AVG(CAST(r.Rating AS {db.FloatType})) FROM dbo.Reviews r WHERE r.CourseId = c.Id AND r.IsHidden = {db.False}), 0) AS ""avgRating""
            FROM dbo.Courses c
            JOIN dbo.Categories cat ON c.CategoryId = cat.Id
            WHERE c.InstructorId = @InstId
            ORDER BY c.CreatedAt DESC;", new { InstId = instId.Value });

        var students = await conn.QueryAsync<dynamic>($@"
            SELECT u.Id AS ""userId"", u.FullName AS ""fullName"", u.Email AS ""email"", c.Title AS ""courseTitle"", e.EnrolledAt AS ""enrolledAt""
            FROM dbo.Enrollments e
            JOIN dbo.Courses c ON e.CourseId = c.Id
            JOIN dbo.Users u ON e.UserId = u.Id
            WHERE c.InstructorId = @InstId
            ORDER BY e.EnrolledAt DESC {db.Limit(30)};", new { InstId = instId.Value });

        var reviews = await conn.QueryAsync<dynamic>($@"
            SELECT r.Id AS ""id"", r.Rating AS ""rating"", r.Comment AS ""comment"", r.CreatedAt AS ""createdAt"",
                   u.FullName AS ""studentName"", c.Title AS ""courseTitle""
            FROM dbo.Reviews r
            JOIN dbo.Courses c ON r.CourseId = c.Id
            JOIN dbo.Users u ON r.UserId = u.Id
            WHERE c.InstructorId = @InstId AND r.IsHidden = {db.False}
            ORDER BY r.CreatedAt DESC {db.Limit(20)};", new { InstId = instId.Value });

        return Ok(new { profile, summary, courses, students, reviews });
    }

    [HttpPost("courses")]
    public async Task<IActionResult> CreateCourse([FromBody] UpsertCourseRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Title))
            return BadRequest(new { message = "Tên khóa học không được để trống." });

        using var conn = db.CreateConnection();
        var instId = await ResolveInstructorIdAsync(conn, req.InstructorId);
        if (!instId.HasValue) return BadRequest(new { message = "Không xác định được giảng viên." });

        var slug = ControllerExtensions.Slugify(req.Title) + "-" + Random.Shared.Next(100, 999);
        var id = await db.InsertIdAsync(
            conn,
            @"INSERT INTO dbo.Courses (
                CategoryId, InstructorId, Title, Slug, ShortDescription, Description,
                ThumbnailUrl, PreviewVideoUrl, Price, DiscountPrice, Level,
                TotalDurationMinutes, IsFeatured, IsBestseller, Status
            )",
            @"VALUES (
                @CategoryId, @InstructorId, @Title, @Slug, @ShortDescription, @Description,
                @ThumbnailUrl, @PreviewVideoUrl, @Price, @DiscountPrice, @Level,
                @TotalDurationMinutes, @IsFeatured, @IsBestseller, @Status
            )",
            new
            {
                req.CategoryId,
                InstructorId = instId.Value,
                Title = req.Title.Trim(),
                Slug = slug,
                ShortDescription = req.ShortDescription.Trim(),
                Description = req.Description.Trim(),
                ThumbnailUrl = string.IsNullOrWhiteSpace(req.ThumbnailUrl) ? "/images/courses/lap-trinh-web.jpg" : req.ThumbnailUrl.Trim(),
                req.PreviewVideoUrl,
                req.Price,
                req.DiscountPrice,
                req.Level,
                req.TotalDurationMinutes,
                IsFeatured = User.GetUserRole() == "Admin" && req.IsFeatured,
                IsBestseller = User.GetUserRole() == "Admin" && req.IsBestseller,
                Status = string.IsNullOrWhiteSpace(req.Status) ? "Published" : req.Status
            });

        return Ok(new { id, slug, message = "Tạo khóa học thành công." });
    }

    [HttpPut("courses/{courseId:int}")]
    public async Task<IActionResult> UpdateCourse(int courseId, [FromBody] UpsertCourseRequest req)
    {
        using var conn = db.CreateConnection();
        if (!await CanEditCourseAsync(conn, courseId))
            return Forbid();

        await conn.ExecuteAsync($@"
            UPDATE dbo.Courses
            SET CategoryId = @CategoryId, Title = @Title, ShortDescription = @ShortDescription,
                Description = @Description, ThumbnailUrl = @ThumbnailUrl, PreviewVideoUrl = @PreviewVideoUrl,
                Price = @Price, DiscountPrice = @DiscountPrice, Level = @Level,
                TotalDurationMinutes = @TotalDurationMinutes, Status = @Status, UpdatedAt = {db.UtcNow}
            WHERE Id = @CourseId;",
            new
            {
                CourseId = courseId,
                req.CategoryId,
                Title = req.Title.Trim(),
                ShortDescription = req.ShortDescription.Trim(),
                Description = req.Description.Trim(),
                ThumbnailUrl = string.IsNullOrWhiteSpace(req.ThumbnailUrl) ? "/images/courses/lap-trinh-web.jpg" : req.ThumbnailUrl.Trim(),
                req.PreviewVideoUrl,
                req.Price,
                req.DiscountPrice,
                req.Level,
                req.TotalDurationMinutes,
                req.Status
            });

        return Ok(new { message = "Cập nhật khóa học thành công." });
    }

    [HttpDelete("courses/{courseId:int}")]
    public async Task<IActionResult> DeleteCourse(int courseId)
    {
        using var conn = db.CreateConnection();
        if (!await CanEditCourseAsync(conn, courseId))
            return Forbid();

        var hasOrders = await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM dbo.OrderDetails WHERE CourseId = @Id", new { Id = courseId });
        if (hasOrders > 0)
        {
            await conn.ExecuteAsync("UPDATE dbo.Courses SET Status = 'Archived' WHERE Id = @Id", new { Id = courseId });
            return Ok(new { message = "Khóa học đã có đơn hàng nên được chuyển sang trạng thái Lưu trữ (Archived)." });
        }

        await conn.ExecuteAsync("DELETE FROM dbo.Courses WHERE Id = @Id", new { Id = courseId });
        return Ok(new { message = "Đã xóa khóa học." });
    }

    [HttpPost("sections")]
    public async Task<IActionResult> CreateSection([FromBody] UpsertSectionRequest req)
    {
        using var conn = db.CreateConnection();
        if (!await CanEditCourseAsync(conn, req.CourseId)) return Forbid();

        var id = await db.InsertIdAsync(
            conn,
            "INSERT INTO dbo.CourseSections (CourseId, Title, SortOrder)",
            "VALUES (@CourseId, @Title, @SortOrder)",
            new { req.CourseId, Title = req.Title.Trim(), req.SortOrder });
        return Ok(new { id, message = "Đã thêm chương học." });
    }

    [HttpDelete("sections/{sectionId:int}")]
    public async Task<IActionResult> DeleteSection(int sectionId)
    {
        using var conn = db.CreateConnection();
        var courseId = await conn.ExecuteScalarAsync<int?>("SELECT CourseId FROM dbo.CourseSections WHERE Id = @Id", new { Id = sectionId });
        if (courseId is null) return NotFound();
        if (!await CanEditCourseAsync(conn, courseId.Value)) return Forbid();

        await conn.ExecuteAsync("DELETE FROM dbo.CourseSections WHERE Id = @Id", new { Id = sectionId });
        return Ok(new { message = "Đã xóa chương học." });
    }

    [HttpPost("lessons")]
    public async Task<IActionResult> CreateLesson([FromBody] UpsertLessonRequest req)
    {
        using var conn = db.CreateConnection();
        var courseId = await conn.ExecuteScalarAsync<int?>("SELECT CourseId FROM dbo.CourseSections WHERE Id = @Id", new { Id = req.SectionId });
        if (courseId is null) return NotFound();
        if (!await CanEditCourseAsync(conn, courseId.Value)) return Forbid();

        var id = await db.InsertIdAsync(
            conn,
            "INSERT INTO dbo.Lessons (SectionId, Title, ContentType, VideoUrl, ArticleContent, DurationMinutes, IsPreview, SortOrder)",
            "VALUES (@SectionId, @Title, @ContentType, @VideoUrl, @ArticleContent, @DurationMinutes, @IsPreview, @SortOrder)",
            new { req.SectionId, Title = req.Title.Trim(), req.ContentType, req.VideoUrl, req.ArticleContent, req.DurationMinutes, req.IsPreview, req.SortOrder });

        return Ok(new { id, message = "Đã thêm bài giảng." });
    }

    [HttpDelete("lessons/{lessonId:int}")]
    public async Task<IActionResult> DeleteLesson(int lessonId)
    {
        using var conn = db.CreateConnection();
        var courseId = await conn.ExecuteScalarAsync<int?>(@"
            SELECT s.CourseId FROM dbo.Lessons l JOIN dbo.CourseSections s ON l.SectionId = s.Id WHERE l.Id = @Id;",
            new { Id = lessonId });
        if (courseId is null) return NotFound();
        if (!await CanEditCourseAsync(conn, courseId.Value)) return Forbid();

        await conn.ExecuteAsync("DELETE FROM dbo.LearningProgress WHERE LessonId = @Id; DELETE FROM dbo.Lessons WHERE Id = @Id;", new { Id = lessonId });
        return Ok(new { message = "Đã xóa bài giảng." });
    }
}
