using Dapper;
using Microsoft.AspNetCore.Mvc;
using NtuLearningHub.Api.Services;

namespace NtuLearningHub.Api.Controllers;

[ApiController]
[Route("api/courses")]
public class CoursesController(DbService db) : ControllerBase
{
    private sealed class CourseDetailRow
    {
        public int id { get; set; }
        public string title { get; set; } = "";
        public string slug { get; set; } = "";
        public string shortDescription { get; set; } = "";
        public string description { get; set; } = "";
        public string thumbnailUrl { get; set; } = "";
        public string? previewVideoUrl { get; set; }
        public decimal price { get; set; }
        public decimal? discountPrice { get; set; }
        public string level { get; set; } = "";
        public string language { get; set; } = "";
        public int totalDurationMinutes { get; set; }
        public bool isFeatured { get; set; }
        public bool isBestseller { get; set; }
        public string status { get; set; } = "";
        public DateTime createdAt { get; set; }
        public int categoryId { get; set; }
        public string categoryName { get; set; } = "";
        public string categorySlug { get; set; } = "";
        public int instructorId { get; set; }
        public int instructorUserId { get; set; }
        public string instructorName { get; set; } = "";
        public string? instructorAvatar { get; set; }
        public string instructorHeadline { get; set; } = "";
        public string instructorExpertise { get; set; } = "";
        public int instructorExperienceYears { get; set; }
        public string? instructorBio { get; set; }
        public double rating { get; set; }
        public int reviewCount { get; set; }
        public int studentCount { get; set; }
    }

    [HttpGet("home")]
    public async Task<IActionResult> GetHome()
    {
        using var conn = db.CreateConnection();
        var courseSelect = $@"
            SELECT c.Id AS ""id"", c.Title AS ""title"", c.Slug AS ""slug"", c.ShortDescription AS ""shortDescription"",
                   c.ThumbnailUrl AS ""thumbnailUrl"", c.Price AS ""price"", c.DiscountPrice AS ""discountPrice"",
                   c.Level AS ""level"", c.TotalDurationMinutes AS ""totalDurationMinutes"",
                   c.IsFeatured AS ""isFeatured"", c.IsBestseller AS ""isBestseller"", c.CreatedAt AS ""createdAt"",
                   cat.Id AS ""categoryId"", cat.Name AS ""categoryName"", cat.Slug AS ""categorySlug"",
                   u.FullName AS ""instructorName"", u.AvatarUrl AS ""instructorAvatar"", i.Headline AS ""instructorHeadline"",
                   COALESCE(rv.AvgRating, 4.8) AS ""rating"", COALESCE(rv.ReviewCount, 0) AS ""reviewCount"",
                   COALESCE(en.StudentCount, 0) AS ""studentCount""
            FROM dbo.Courses c
            JOIN dbo.Categories cat ON c.CategoryId = cat.Id
            JOIN dbo.Instructors i ON c.InstructorId = i.Id
            JOIN dbo.Users u ON i.UserId = u.Id
            LEFT JOIN (
                SELECT CourseId, AVG(CAST(Rating AS {db.FloatType})) AS AvgRating, COUNT(*) AS ReviewCount
                FROM dbo.Reviews WHERE IsHidden = {db.False} GROUP BY CourseId
            ) rv ON rv.CourseId = c.Id
            LEFT JOIN (
                SELECT CourseId, COUNT(*) AS StudentCount FROM dbo.Enrollments GROUP BY CourseId
            ) en ON en.CourseId = c.Id
            WHERE c.Status = 'Published'";

        var allCourses = (await conn.QueryAsync<dynamic>(courseSelect + " ORDER BY c.CreatedAt DESC")).ToList();
        var categories = await conn.QueryAsync<dynamic>(@"
            SELECT c.Id AS ""id"", c.Name AS ""name"", c.Slug AS ""slug"", c.Icon AS ""icon"", c.Description AS ""description"",
                   (SELECT COUNT(*) FROM dbo.Courses co WHERE co.CategoryId = c.Id AND co.Status = 'Published') AS ""courseCount""
            FROM dbo.Categories c ORDER BY c.DisplayOrder;");

        var instructors = await conn.QueryAsync<dynamic>(@"
            SELECT i.Id AS ""id"", u.FullName AS ""fullName"", u.AvatarUrl AS ""avatarUrl"", i.Headline AS ""headline"",
                   i.Expertise AS ""expertise"", i.ExperienceYears AS ""experienceYears"", i.Bio AS ""bio"",
                   (SELECT COUNT(*) FROM dbo.Courses c WHERE c.InstructorId = i.Id AND c.Status = 'Published') AS ""courseCount"",
                   (SELECT COUNT(*) FROM dbo.Enrollments e JOIN dbo.Courses c ON e.CourseId = c.Id WHERE c.InstructorId = i.Id) AS ""totalStudents""
            FROM dbo.Instructors i
            JOIN dbo.Users u ON i.UserId = u.Id
            ORDER BY ""totalStudents"" DESC;");

        var testimonials = await conn.QueryAsync<dynamic>($@"
            SELECT r.Id AS ""id"", r.Rating AS ""rating"", r.Comment AS ""comment"", r.CreatedAt AS ""createdAt"",
                   u.FullName AS ""studentName"", u.AvatarUrl AS ""studentAvatar"",
                   c.Title AS ""courseTitle"", c.Slug AS ""courseSlug""
            FROM dbo.Reviews r
            JOIN dbo.Users u ON r.UserId = u.Id
            JOIN dbo.Courses c ON r.CourseId = c.Id
            WHERE r.IsHidden = {db.False} AND r.Rating >= 4
            ORDER BY r.CreatedAt DESC
            {db.Limit(6)};");

        var stats = await conn.QueryFirstAsync<dynamic>(@"
            SELECT (SELECT COUNT(*) FROM dbo.Courses WHERE Status = 'Published') AS ""totalCourses"",
                   (SELECT COUNT(*) FROM dbo.Users u JOIN dbo.Roles r ON u.RoleId = r.Id WHERE r.Name = 'Student') AS ""totalStudents"",
                   (SELECT COUNT(*) FROM dbo.Instructors) AS ""totalInstructors"",
                   (SELECT COUNT(*) FROM dbo.Enrollments) AS ""totalEnrollments"";");

        return Ok(new
        {
            categories,
            bestsellers = allCourses.Where(x => (bool)x.isBestseller).Take(8),
            newest = allCourses.Take(8),
            topRated = allCourses.OrderByDescending(x => Convert.ToDouble(x.rating)).ThenByDescending(x => Convert.ToInt32(x.studentCount)).Take(8),
            instructors,
            testimonials,
            stats
        });
    }

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        using var conn = db.CreateConnection();
        var list = await conn.QueryAsync<dynamic>(@"
            SELECT c.Id AS ""id"", c.Name AS ""name"", c.Slug AS ""slug"", c.Icon AS ""icon"", c.Description AS ""description"",
                   (SELECT COUNT(*) FROM dbo.Courses co WHERE co.CategoryId = c.Id AND co.Status = 'Published') AS ""courseCount""
            FROM dbo.Categories c ORDER BY c.DisplayOrder;");
        return Ok(list);
    }

    [HttpGet]
    public async Task<IActionResult> GetCourses(
        [FromQuery] string? q,
        [FromQuery] string? category,
        [FromQuery] string? priceRange,
        [FromQuery] string? level,
        [FromQuery] double? minRating,
        [FromQuery] string? sort = "popular",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 9)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        using var conn = db.CreateConnection();
        var where = new List<string> { "c.Status = 'Published'" };
        var p = new DynamicParameters();

        if (!string.IsNullOrWhiteSpace(q))
        {
            where.Add("(LOWER(c.Title) LIKE LOWER(@Search) OR LOWER(c.ShortDescription) LIKE LOWER(@Search) OR LOWER(u.FullName) LIKE LOWER(@Search))");
            p.Add("Search", $"%{q.Trim()}%");
        }
        if (!string.IsNullOrWhiteSpace(category) && category != "all")
        {
            where.Add("cat.Slug = @Category");
            p.Add("Category", category.Trim());
        }
        if (!string.IsNullOrWhiteSpace(level) && level != "all")
        {
            where.Add("c.Level = @Level");
            p.Add("Level", level.Trim());
        }

        const string effectivePrice = "COALESCE(c.DiscountPrice, c.Price)";
        switch (priceRange)
        {
            case "free":
                where.Add($"{effectivePrice} = 0");
                break;
            case "under500":
                where.Add($"{effectivePrice} > 0 AND {effectivePrice} < 500000");
                break;
            case "500to1000":
                where.Add($"{effectivePrice} >= 500000 AND {effectivePrice} <= 1000000");
                break;
            case "over1000":
                where.Add($"{effectivePrice} > 1000000");
                break;
        }

        if (minRating.HasValue && minRating.Value > 0)
        {
            where.Add("COALESCE(rv.AvgRating, 4.8) >= @MinRating");
            p.Add("MinRating", minRating.Value);
        }

        var orderBy = sort switch
        {
            "newest" => "c.CreatedAt DESC",
            "price_asc" => $"{effectivePrice} ASC",
            "price_desc" => $"{effectivePrice} DESC",
            "rating" => "COALESCE(rv.AvgRating, 4.8) DESC, COALESCE(en.StudentCount, 0) DESC",
            _ => "c.IsBestseller DESC, COALESCE(en.StudentCount, 0) DESC, c.CreatedAt DESC"
        };

        var whereSql = string.Join(" AND ", where);
        var fromSql = $@"
            FROM dbo.Courses c
            JOIN dbo.Categories cat ON c.CategoryId = cat.Id
            JOIN dbo.Instructors i ON c.InstructorId = i.Id
            JOIN dbo.Users u ON i.UserId = u.Id
            LEFT JOIN (
                SELECT CourseId, AVG(CAST(Rating AS {db.FloatType})) AS AvgRating, COUNT(*) AS ReviewCount
                FROM dbo.Reviews WHERE IsHidden = {db.False} GROUP BY CourseId
            ) rv ON rv.CourseId = c.Id
            LEFT JOIN (
                SELECT CourseId, COUNT(*) AS StudentCount FROM dbo.Enrollments GROUP BY CourseId
            ) en ON en.CourseId = c.Id
            WHERE {whereSql}";

        var total = await conn.ExecuteScalarAsync<int>($"SELECT COUNT(*) {fromSql}", p);

        p.Add("Offset", (page - 1) * pageSize);
        p.Add("PageSize", pageSize);

        var pagingClause = db.IsPostgres
            ? "LIMIT @PageSize OFFSET @Offset"
            : "OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY";

        var items = await conn.QueryAsync<dynamic>($@"
            SELECT c.Id AS ""id"", c.Title AS ""title"", c.Slug AS ""slug"", c.ShortDescription AS ""shortDescription"",
                   c.ThumbnailUrl AS ""thumbnailUrl"", c.Price AS ""price"", c.DiscountPrice AS ""discountPrice"",
                   c.Level AS ""level"", c.TotalDurationMinutes AS ""totalDurationMinutes"",
                   c.IsFeatured AS ""isFeatured"", c.IsBestseller AS ""isBestseller"", c.CreatedAt AS ""createdAt"",
                   cat.Id AS ""categoryId"", cat.Name AS ""categoryName"", cat.Slug AS ""categorySlug"",
                   u.FullName AS ""instructorName"", u.AvatarUrl AS ""instructorAvatar"", i.Headline AS ""instructorHeadline"",
                   COALESCE(rv.AvgRating, 4.8) AS ""rating"", COALESCE(rv.ReviewCount, 0) AS ""reviewCount"",
                   COALESCE(en.StudentCount, 0) AS ""studentCount""
            {fromSql}
            ORDER BY {orderBy}
            {pagingClause};", p);

        return Ok(new { items, total, page, pageSize, totalPages = (int)Math.Ceiling(total / (double)pageSize) });
    }

    [HttpGet("{slugOrId}")]
    public async Task<IActionResult> GetCourseDetail(string slugOrId)
    {
        using var conn = db.CreateConnection();
        var isId = int.TryParse(slugOrId, out var cid);
        var course = await conn.QueryFirstOrDefaultAsync<CourseDetailRow>($@"
            SELECT c.Id AS id, c.Title AS title, c.Slug AS slug, c.ShortDescription AS shortDescription,
                   c.Description AS description, c.ThumbnailUrl AS thumbnailUrl, c.PreviewVideoUrl AS previewVideoUrl,
                   c.Price AS price, c.DiscountPrice AS discountPrice, c.Level AS level, c.Language AS language,
                   c.TotalDurationMinutes AS totalDurationMinutes, c.IsFeatured AS isFeatured, c.IsBestseller AS isBestseller,
                   c.Status AS status, c.CreatedAt AS createdAt,
                   cat.Id AS categoryId, cat.Name AS categoryName, cat.Slug AS categorySlug,
                   i.Id AS instructorId, i.UserId AS instructorUserId, u.FullName AS instructorName,
                   u.AvatarUrl AS instructorAvatar, i.Headline AS instructorHeadline, i.Expertise AS instructorExpertise,
                   i.ExperienceYears AS instructorExperienceYears, i.Bio AS instructorBio,
                   COALESCE(rv.AvgRating, 4.8) AS rating, COALESCE(rv.ReviewCount, 0) AS reviewCount,
                   COALESCE(en.StudentCount, 0) AS studentCount
            FROM dbo.Courses c
            JOIN dbo.Categories cat ON c.CategoryId = cat.Id
            JOIN dbo.Instructors i ON c.InstructorId = i.Id
            JOIN dbo.Users u ON i.UserId = u.Id
            LEFT JOIN (
                SELECT CourseId, AVG(CAST(Rating AS {db.FloatType})) AS AvgRating, COUNT(*) AS ReviewCount
                FROM dbo.Reviews WHERE IsHidden = {db.False} GROUP BY CourseId
            ) rv ON rv.CourseId = c.Id
            LEFT JOIN (
                SELECT CourseId, COUNT(*) AS StudentCount FROM dbo.Enrollments GROUP BY CourseId
            ) en ON en.CourseId = c.Id
            WHERE {(isId ? "c.Id = @Key" : "c.Slug = @Key")};",
            new { Key = isId ? (object)cid : slugOrId });

        if (course is null) return NotFound(new { message = "Không tìm thấy khóa học." });

        int courseId = course.id;
        var currentUserId = User.GetUserId();
        var currentRole = User.GetUserRole();
        var isEnrolled = false;
        if (currentUserId.HasValue)
        {
            isEnrolled = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM dbo.Enrollments WHERE UserId = @UserId AND CourseId = @CourseId",
                new { UserId = currentUserId.Value, CourseId = courseId }) > 0;
        }
        var canAccessPaid = isEnrolled || currentRole == "Admin" || (currentUserId.HasValue && currentUserId.Value == course.instructorUserId);

        var sections = (await conn.QueryAsync<dynamic>(
            @"SELECT Id AS ""id"", Title AS ""title"", SortOrder AS ""sortOrder"" FROM dbo.CourseSections WHERE CourseId = @CourseId ORDER BY SortOrder;",
            new { CourseId = courseId })).ToList();

        var lessons = (await conn.QueryAsync<dynamic>($@"
            SELECT l.Id AS ""id"", l.SectionId AS ""sectionId"", l.Title AS ""title"", l.ContentType AS ""contentType"",
                   l.DurationMinutes AS ""durationMinutes"", l.IsPreview AS ""isPreview"", l.SortOrder AS ""sortOrder"",
                   CASE WHEN l.IsPreview = {db.True} OR @CanAccess = 1 THEN l.VideoUrl ELSE NULL END AS ""videoUrl"",
                   CASE WHEN l.IsPreview = {db.True} OR @CanAccess = 1 THEN l.ArticleContent ELSE NULL END AS ""articleContent""
            FROM dbo.Lessons l
            JOIN dbo.CourseSections s ON l.SectionId = s.Id
            WHERE s.CourseId = @CourseId
            ORDER BY s.SortOrder, l.SortOrder;",
            new { CourseId = courseId, CanAccess = canAccessPaid ? 1 : 0 })).ToList();

        var curriculum = sections.Select(s => new
        {
            id = (int)s.id,
            title = (string)s.title,
            sortOrder = (int)s.sortOrder,
            lessons = lessons.Where(l => (int)l.sectionId == (int)s.id).ToList()
        });

        return Ok(new { course, curriculum, isEnrolled });
    }
}
