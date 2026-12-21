using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NtuLearningHub.Api.Services;

namespace NtuLearningHub.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/learning")]
public class LearningController(DbService db) : ControllerBase
{
    private sealed class CourseClassroomRow
    {
        public int id { get; set; }
        public string title { get; set; } = "";
        public string slug { get; set; } = "";
        public string thumbnailUrl { get; set; } = "";
        public string shortDescription { get; set; } = "";
        public string instructorName { get; set; } = "";
        public int instructorUserId { get; set; }
        public string categoryName { get; set; } = "";
    }

    private sealed class ToggleLessonInfo
    {
        public int Id { get; set; }
        public int CourseId { get; set; }
        public int InstructorUserId { get; set; }
    }

    private sealed class ProgressRow
    {
        public int Id { get; set; }
        public bool IsCompleted { get; set; }
    }

    [HttpGet("my-courses")]
    public async Task<IActionResult> MyCourses()
    {
        var userId = User.GetUserId()!.Value;
        using var conn = db.CreateConnection();
        var courses = await conn.QueryAsync<dynamic>($@"
            SELECT c.Id AS ""id"", c.Title AS ""title"", c.Slug AS ""slug"", c.ThumbnailUrl AS ""thumbnailUrl"",
                   c.Level AS ""level"", c.TotalDurationMinutes AS ""totalDurationMinutes"",
                   cat.Name AS ""categoryName"", u.FullName AS ""instructorName"",
                   e.EnrolledAt AS ""enrolledAt"",
                   (SELECT COUNT(*) FROM dbo.Lessons l JOIN dbo.CourseSections s ON l.SectionId = s.Id WHERE s.CourseId = c.Id) AS ""totalLessons"",
                   (SELECT COUNT(*) FROM dbo.LearningProgress lp WHERE lp.UserId = @UserId AND lp.CourseId = c.Id AND lp.IsCompleted = {db.True}) AS ""completedLessons""
            FROM dbo.Enrollments e
            JOIN dbo.Courses c ON e.CourseId = c.Id
            JOIN dbo.Categories cat ON c.CategoryId = cat.Id
            JOIN dbo.Instructors i ON c.InstructorId = i.Id
            JOIN dbo.Users u ON i.UserId = u.Id
            WHERE e.UserId = @UserId
            ORDER BY e.EnrolledAt DESC;", new { UserId = userId });

        var list = courses.Select(c =>
        {
            int total = Convert.ToInt32(c.totalLessons);
            int done = Convert.ToInt32(c.completedLessons);
            int pct = total > 0 ? (int)Math.Round(done * 100.0 / total) : 0;
            return new
            {
                id = (int)c.id,
                title = (string)c.title,
                slug = (string)c.slug,
                thumbnailUrl = (string)c.thumbnailUrl,
                level = (string)c.level,
                totalDurationMinutes = (int)c.totalDurationMinutes,
                categoryName = (string)c.categoryName,
                instructorName = (string)c.instructorName,
                enrolledAt = (DateTime)c.enrolledAt,
                totalLessons = total,
                completedLessons = done,
                progressPercent = pct
            };
        });

        return Ok(list);
    }

    [HttpGet("course/{courseId:int}")]
    public async Task<IActionResult> GetCourseClassroom(int courseId)
    {
        var userId = User.GetUserId()!.Value;
        var role = User.GetUserRole();
        using var conn = db.CreateConnection();

        var course = await conn.QueryFirstOrDefaultAsync<CourseClassroomRow>(@"
            SELECT c.Id AS id, c.Title AS title, c.Slug AS slug, c.ThumbnailUrl AS thumbnailUrl,
                   c.ShortDescription AS shortDescription, u.FullName AS instructorName,
                   i.UserId AS instructorUserId, cat.Name AS categoryName
            FROM dbo.Courses c
            JOIN dbo.Categories cat ON c.CategoryId = cat.Id
            JOIN dbo.Instructors i ON c.InstructorId = i.Id
            JOIN dbo.Users u ON i.UserId = u.Id
            WHERE c.Id = @CourseId;", new { CourseId = courseId });

        if (course is null) return NotFound(new { message = "Không tìm thấy khóa học." });

        bool isEnrolled = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(*) FROM dbo.Enrollments WHERE UserId = @UserId AND CourseId = @CourseId",
            new { UserId = userId, CourseId = courseId }) > 0;

        if (!isEnrolled && role != "Admin" && userId != course.instructorUserId)
            return StatusCode(403, new { message = "Bạn chưa sở hữu khóa học này. Vui lòng mua khóa học để truy cập nội dung bài giảng." });

        var sections = (await conn.QueryAsync<dynamic>(
            @"SELECT Id AS ""id"", Title AS ""title"", SortOrder AS ""sortOrder"" FROM dbo.CourseSections WHERE CourseId = @CourseId ORDER BY SortOrder;",
            new { CourseId = courseId })).ToList();

        var lessons = (await conn.QueryAsync<dynamic>($@"
            SELECT l.Id AS ""id"", l.SectionId AS ""sectionId"", l.Title AS ""title"", l.ContentType AS ""contentType"",
                   l.VideoUrl AS ""videoUrl"", l.ArticleContent AS ""articleContent"",
                   l.DurationMinutes AS ""durationMinutes"", l.IsPreview AS ""isPreview"", l.SortOrder AS ""sortOrder"",
                   CASE WHEN lp.IsCompleted = {db.True} THEN {db.True} ELSE {db.False} END AS ""isCompleted""
            FROM dbo.Lessons l
            JOIN dbo.CourseSections s ON l.SectionId = s.Id
            LEFT JOIN dbo.LearningProgress lp ON lp.LessonId = l.Id AND lp.UserId = @UserId
            WHERE s.CourseId = @CourseId
            ORDER BY s.SortOrder, l.SortOrder;",
            new { CourseId = courseId, UserId = userId })).ToList();

        int total = lessons.Count;
        int completed = lessons.Count(l => Convert.ToBoolean(l.isCompleted));
        int progressPercent = total > 0 ? (int)Math.Round(completed * 100.0 / total) : 0;

        var curriculum = sections.Select(s => new
        {
            id = (int)s.id,
            title = (string)s.title,
            sortOrder = (int)s.sortOrder,
            lessons = lessons.Where(l => (int)l.sectionId == (int)s.id).ToList()
        });

        return Ok(new { course, curriculum, totalLessons = total, completedLessons = completed, progressPercent });
    }

    [HttpPost("lessons/{lessonId:int}/toggle-complete")]
    public async Task<IActionResult> ToggleLessonComplete(int lessonId)
    {
        var userId = User.GetUserId()!.Value;
        var role = User.GetUserRole();
        using var conn = db.CreateConnection();

        var lessonInfo = await conn.QueryFirstOrDefaultAsync<ToggleLessonInfo>(@"
            SELECT l.Id, s.CourseId, i.UserId AS InstructorUserId
            FROM dbo.Lessons l
            JOIN dbo.CourseSections s ON l.SectionId = s.Id
            JOIN dbo.Courses c ON s.CourseId = c.Id
            JOIN dbo.Instructors i ON c.InstructorId = i.Id
            WHERE l.Id = @LessonId;", new { LessonId = lessonId });

        if (lessonInfo is null) return NotFound();
        int courseId = lessonInfo.CourseId;

        bool isEnrolled = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(*) FROM dbo.Enrollments WHERE UserId = @UserId AND CourseId = @CourseId",
            new { UserId = userId, CourseId = courseId }) > 0;
        if (!isEnrolled && role != "Admin" && userId != lessonInfo.InstructorUserId)
            return Forbid();

        var existing = await conn.QueryFirstOrDefaultAsync<ProgressRow>(
            "SELECT Id, IsCompleted FROM dbo.LearningProgress WHERE UserId = @UserId AND LessonId = @LessonId;",
            new { UserId = userId, LessonId = lessonId });

        bool newState;
        if (existing is null)
        {
            await conn.ExecuteAsync(@"
                INSERT INTO dbo.LearningProgress (UserId, CourseId, LessonId, IsCompleted)
                VALUES (@UserId, @CourseId, @LessonId, @State);",
                new { UserId = userId, CourseId = courseId, LessonId = lessonId, State = true });
            newState = true;
        }
        else
        {
            newState = !existing.IsCompleted;
            await conn.ExecuteAsync(
                $"UPDATE dbo.LearningProgress SET IsCompleted = @State, CompletedAt = {db.UtcNow} WHERE Id = @Id;",
                new { State = newState, Id = existing.Id });
        }

        var total = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(*) FROM dbo.Lessons l JOIN dbo.CourseSections s ON l.SectionId = s.Id WHERE s.CourseId = @CourseId;",
            new { CourseId = courseId });
        var done = await conn.ExecuteScalarAsync<int>(
            $"SELECT COUNT(*) FROM dbo.LearningProgress WHERE UserId = @UserId AND CourseId = @CourseId AND IsCompleted = {db.True};",
            new { UserId = userId, CourseId = courseId });

        return Ok(new
        {
            lessonId,
            isCompleted = newState,
            totalLessons = total,
            completedLessons = done,
            progressPercent = total > 0 ? (int)Math.Round(done * 100.0 / total) : 0
        });
    }
}
