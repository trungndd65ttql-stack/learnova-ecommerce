using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NtuLearningHub.Api.Models;
using NtuLearningHub.Api.Services;

namespace NtuLearningHub.Api.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin")]
public class AdminController(DbService db) : ControllerBase
{
    private sealed class PaidOrderMetricRow
    {
        public DateTime PaidAt { get; set; }
        public decimal TotalAmount { get; set; }
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard()
    {
        using var conn = db.CreateConnection();
        var kpis = await conn.QueryFirstAsync<dynamic>(@"
            SELECT
                COALESCE((SELECT SUM(TotalAmount) FROM dbo.Orders WHERE Status = 'Paid'), 0) AS ""totalRevenue"",
                (SELECT COUNT(*) FROM dbo.Orders) AS ""totalOrders"",
                (SELECT COUNT(*) FROM dbo.Users u JOIN dbo.Roles r ON u.RoleId = r.Id WHERE r.Name = 'Student') AS ""totalStudents"",
                (SELECT COUNT(*) FROM dbo.Instructors) AS ""totalInstructors"",
                (SELECT COUNT(*) FROM dbo.Courses) AS ""totalCourses"",
                (SELECT COUNT(*) FROM dbo.Payments WHERE Status = 'Success') AS ""successfulPayments"";");

        var paidOrders = await conn.QueryAsync<PaidOrderMetricRow>(
            "SELECT PaidAt, TotalAmount FROM dbo.Orders WHERE Status = 'Paid' AND PaidAt IS NOT NULL;");

        var monthlyRevenue = paidOrders
            .GroupBy(o => new { o.PaidAt.Year, o.PaidAt.Month })
            .OrderBy(g => g.Key.Year).ThenBy(g => g.Key.Month)
            .Select(g => new
            {
                month = $"{g.Key.Month:D2}/{g.Key.Year}",
                yr = g.Key.Year,
                mo = g.Key.Month,
                revenue = g.Sum(x => x.TotalAmount),
                orders = g.Count()
            });

        var enrolledDates = await conn.QueryAsync<DateTime>("SELECT EnrolledAt FROM dbo.Enrollments;");
        var monthlyStudents = enrolledDates
            .GroupBy(d => new { d.Year, d.Month })
            .OrderBy(g => g.Key.Year).ThenBy(g => g.Key.Month)
            .Select(g => new
            {
                month = $"{g.Key.Month:D2}/{g.Key.Year}",
                yr = g.Key.Year,
                mo = g.Key.Month,
                enrollments = g.Count()
            });

        var topCourses = await conn.QueryAsync<dynamic>($@"
            SELECT c.Id AS ""id"", c.Title AS ""title"", c.Slug AS ""slug"",
                   COUNT(e.Id) AS ""enrollments"",
                   COALESCE((SELECT SUM(od.UnitPrice) FROM dbo.OrderDetails od JOIN dbo.Orders o ON od.OrderId = o.Id WHERE od.CourseId = c.Id AND o.Status = 'Paid'), 0) AS ""revenue""
            FROM dbo.Courses c
            LEFT JOIN dbo.Enrollments e ON e.CourseId = c.Id
            GROUP BY c.Id, c.Title, c.Slug
            ORDER BY ""enrollments"" DESC, ""revenue"" DESC {db.Limit(6)};");

        var recentOrders = await conn.QueryAsync<dynamic>($@"
            SELECT o.Id AS ""id"", o.OrderCode AS ""orderCode"", o.TotalAmount AS ""totalAmount"",
                   o.Status AS ""status"", o.PaymentMethod AS ""paymentMethod"", o.CreatedAt AS ""createdAt"",
                   u.FullName AS ""customerName"", u.Email AS ""customerEmail""
            FROM dbo.Orders o
            JOIN dbo.Users u ON o.UserId = u.Id
            ORDER BY o.CreatedAt DESC {db.Limit(10)};");

        return Ok(new { kpis, monthlyRevenue, monthlyStudents, topCourses, recentOrders });
    }

    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        using var conn = db.CreateConnection();
        var users = await conn.QueryAsync<dynamic>(@"
            SELECT u.Id AS ""id"", u.FullName AS ""fullName"", u.Email AS ""email"", u.Phone AS ""phone"",
                   u.IsActive AS ""isActive"", u.CreatedAt AS ""createdAt"",
                   r.Id AS ""roleId"", r.Name AS ""roleName"", r.DisplayName AS ""roleDisplayName""
            FROM dbo.Users u JOIN dbo.Roles r ON u.RoleId = r.Id
            ORDER BY u.CreatedAt DESC;");
        var roles = await conn.QueryAsync<dynamic>(@"SELECT Id AS ""id"", Name AS ""name"", DisplayName AS ""displayName"", Description AS ""description"" FROM dbo.Roles;");
        return Ok(new { users, roles });
    }

    [HttpPut("users/{id:int}")]
    public async Task<IActionResult> UpdateUser(int id, [FromBody] UpdateUserAdminRequest req)
    {
        using var conn = db.CreateConnection();
        await conn.ExecuteAsync($@"
            UPDATE dbo.Users
            SET RoleId = @RoleId, IsActive = @IsActive, FullName = @FullName, Phone = @Phone, UpdatedAt = {db.UtcNow}
            WHERE Id = @Id;", new { Id = id, req.RoleId, req.IsActive, FullName = req.FullName.Trim(), req.Phone });

        var roleName = await conn.ExecuteScalarAsync<string>("SELECT Name FROM dbo.Roles WHERE Id = @RoleId", new { req.RoleId });
        if (roleName == "Instructor")
        {
            var exists = await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM dbo.Instructors WHERE UserId = @UserId", new { UserId = id });
            if (exists == 0)
            {
                await conn.ExecuteAsync(@"
                    INSERT INTO dbo.Instructors (UserId, Headline, Expertise, ExperienceYears, Bio)
                    VALUES (@UserId, @Headline, @Expertise, 3, @Bio);",
                    new { UserId = id, Headline = "Giảng viên Learnova", Expertise = "Chuyên môn đa ngành", Bio = "Giảng viên tham gia đào tạo tại Learnova." });
            }
        }
        return Ok(new { message = "Cập nhật tài khoản thành công." });
    }

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        using var conn = db.CreateConnection();
        return Ok(await conn.QueryAsync<dynamic>(@"
            SELECT c.Id AS ""id"", c.Name AS ""name"", c.Slug AS ""slug"", c.Icon AS ""icon"", c.Description AS ""description"", c.DisplayOrder AS ""displayOrder"",
                   (SELECT COUNT(*) FROM dbo.Courses co WHERE co.CategoryId = c.Id) AS ""courseCount""
            FROM dbo.Categories c ORDER BY c.DisplayOrder;"));
    }

    [HttpPost("categories")]
    public async Task<IActionResult> CreateCategory([FromBody] UpsertCategoryRequest req)
    {
        using var conn = db.CreateConnection();
        var slug = string.IsNullOrWhiteSpace(req.Slug) ? ControllerExtensions.Slugify(req.Name) : req.Slug.Trim();
        var id = await db.InsertIdAsync(
            conn,
            "INSERT INTO dbo.Categories (Name, Slug, Icon, Description, DisplayOrder)",
            "VALUES (@Name, @Slug, @Icon, @Description, @DisplayOrder)",
            new { Name = req.Name.Trim(), Slug = slug, req.Icon, req.Description, req.DisplayOrder });
        return Ok(new { id, message = "Đã thêm danh mục." });
    }

    [HttpPut("categories/{id:int}")]
    public async Task<IActionResult> UpdateCategory(int id, [FromBody] UpsertCategoryRequest req)
    {
        using var conn = db.CreateConnection();
        await conn.ExecuteAsync(@"
            UPDATE dbo.Categories SET Name = @Name, Slug = @Slug, Icon = @Icon, Description = @Description, DisplayOrder = @DisplayOrder
            WHERE Id = @Id;", new { Id = id, Name = req.Name.Trim(), Slug = req.Slug.Trim(), req.Icon, req.Description, req.DisplayOrder });
        return Ok(new { message = "Đã cập nhật danh mục." });
    }

    [HttpDelete("categories/{id:int}")]
    public async Task<IActionResult> DeleteCategory(int id)
    {
        using var conn = db.CreateConnection();
        var inUse = await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM dbo.Courses WHERE CategoryId = @Id", new { Id = id });
        if (inUse > 0) return BadRequest(new { message = "Không thể xóa danh mục đang có khóa học." });
        await conn.ExecuteAsync("DELETE FROM dbo.Categories WHERE Id = @Id", new { Id = id });
        return Ok(new { message = "Đã xóa danh mục." });
    }

    [HttpGet("courses")]
    public async Task<IActionResult> GetAllCourses()
    {
        using var conn = db.CreateConnection();
        return Ok(await conn.QueryAsync<dynamic>(@"
            SELECT c.Id AS ""id"", c.Title AS ""title"", c.Slug AS ""slug"", c.CategoryId AS ""categoryId"", cat.Name AS ""categoryName"",
                   c.InstructorId AS ""instructorId"", u.FullName AS ""instructorName"",
                   c.Price AS ""price"", c.DiscountPrice AS ""discountPrice"", c.Level AS ""level"", c.Status AS ""status"",
                   c.IsFeatured AS ""isFeatured"", c.IsBestseller AS ""isBestseller"", c.ThumbnailUrl AS ""thumbnailUrl"",
                   c.ShortDescription AS ""shortDescription"", c.Description AS ""description"", c.TotalDurationMinutes AS ""totalDurationMinutes"",
                   (SELECT COUNT(*) FROM dbo.Enrollments e WHERE e.CourseId = c.Id) AS ""studentCount""
            FROM dbo.Courses c
            JOIN dbo.Categories cat ON c.CategoryId = cat.Id
            JOIN dbo.Instructors i ON c.InstructorId = i.Id
            JOIN dbo.Users u ON i.UserId = u.Id
            ORDER BY c.CreatedAt DESC;"));
    }

    [HttpGet("instructors")]
    public async Task<IActionResult> GetInstructors()
    {
        using var conn = db.CreateConnection();
        return Ok(await conn.QueryAsync<dynamic>(@"
            SELECT i.Id AS ""id"", u.FullName AS ""fullName"", u.Email AS ""email"", i.Headline AS ""headline"",
                   i.Expertise AS ""expertise"", i.ExperienceYears AS ""experienceYears"",
                   (SELECT COUNT(*) FROM dbo.Courses c WHERE c.InstructorId = i.Id) AS ""courseCount""
            FROM dbo.Instructors i JOIN dbo.Users u ON i.UserId = u.Id;"));
    }

    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders()
    {
        using var conn = db.CreateConnection();
        return Ok(await conn.QueryAsync<dynamic>(@"
            SELECT o.Id AS ""id"", o.OrderCode AS ""orderCode"", o.SubTotal AS ""subTotal"", o.DiscountAmount AS ""discountAmount"",
                   o.TotalAmount AS ""totalAmount"", o.Status AS ""status"", o.PaymentMethod AS ""paymentMethod"",
                   o.CreatedAt AS ""createdAt"", o.PaidAt AS ""paidAt"",
                   u.FullName AS ""customerName"", u.Email AS ""customerEmail""
            FROM dbo.Orders o JOIN dbo.Users u ON o.UserId = u.Id
            ORDER BY o.CreatedAt DESC;"));
    }

    [HttpPut("orders/{id:int}/status")]
    public async Task<IActionResult> UpdateOrderStatus(int id, [FromBody] UpdateOrderStatusRequest req)
    {
        using var conn = db.CreateConnection();
        await conn.ExecuteAsync("UPDATE dbo.Orders SET Status = @Status WHERE Id = @Id", new { Id = id, req.Status });
        return Ok(new { message = "Đã cập nhật trạng thái đơn hàng." });
    }

    [HttpGet("payments")]
    public async Task<IActionResult> GetPayments()
    {
        using var conn = db.CreateConnection();
        return Ok(await conn.QueryAsync<dynamic>(@"
            SELECT p.Id AS ""id"", p.OrderId AS ""orderId"", o.OrderCode AS ""orderCode"", p.TxnRef AS ""txnRef"",
                   p.Gateway AS ""gateway"", p.BankCode AS ""bankCode"", p.Amount AS ""amount"",
                   p.TransactionNo AS ""transactionNo"", p.ResponseCode AS ""responseCode"",
                   p.Status AS ""status"", p.CreatedAt AS ""createdAt"", p.VerifiedAt AS ""verifiedAt"",
                   u.FullName AS ""customerName""
            FROM dbo.Payments p
            JOIN dbo.Orders o ON p.OrderId = o.Id
            JOIN dbo.Users u ON o.UserId = u.Id
            ORDER BY p.CreatedAt DESC;"));
    }

    [HttpGet("coupons")]
    public async Task<IActionResult> GetCoupons()
    {
        using var conn = db.CreateConnection();
        return Ok(await conn.QueryAsync<dynamic>(@"SELECT Id AS ""id"", Code AS ""code"", Description AS ""description"", DiscountType AS ""discountType"", DiscountValue AS ""discountValue"", MinOrderAmount AS ""minOrderAmount"", MaxDiscountAmount AS ""maxDiscountAmount"", UsageLimit AS ""usageLimit"", UsedCount AS ""usedCount"", ExpiresAt AS ""expiresAt"", IsActive AS ""isActive"" FROM dbo.Coupons ORDER BY CreatedAt DESC;"));
    }

    [HttpPost("coupons")]
    public async Task<IActionResult> CreateCoupon([FromBody] UpsertCouponRequest req)
    {
        using var conn = db.CreateConnection();
        var id = await db.InsertIdAsync(
            conn,
            "INSERT INTO dbo.Coupons (Code, Description, DiscountType, DiscountValue, MinOrderAmount, MaxDiscountAmount, UsageLimit, ExpiresAt, IsActive)",
            "VALUES (@Code, @Description, @DiscountType, @DiscountValue, @MinOrderAmount, @MaxDiscountAmount, @UsageLimit, @ExpiresAt, @IsActive)",
            new { Code = req.Code.Trim().ToUpperInvariant(), req.Description, req.DiscountType, req.DiscountValue, req.MinOrderAmount, req.MaxDiscountAmount, req.UsageLimit, req.ExpiresAt, req.IsActive });
        return Ok(new { id, message = "Đã tạo mã giảm giá." });
    }

    [HttpPut("coupons/{id:int}/toggle")]
    public async Task<IActionResult> ToggleCoupon(int id)
    {
        using var conn = db.CreateConnection();
        await conn.ExecuteAsync($"UPDATE dbo.Coupons SET IsActive = CASE WHEN IsActive = {db.True} THEN {db.False} ELSE {db.True} END WHERE Id = @Id;", new { Id = id });
        return Ok(new { message = "Đã đổi trạng thái mã giảm giá." });
    }

    [HttpDelete("coupons/{id:int}")]
    public async Task<IActionResult> DeleteCoupon(int id)
    {
        using var conn = db.CreateConnection();
        await conn.ExecuteAsync("DELETE FROM dbo.Coupons WHERE Id = @Id", new { Id = id });
        return Ok(new { message = "Đã xóa mã giảm giá." });
    }

    [HttpPost("forum/posts/{id:int}/toggle-hide")]
    public async Task<IActionResult> ToggleHidePost(int id)
    {
        using var conn = db.CreateConnection();
        await conn.ExecuteAsync($"UPDATE dbo.ForumPosts SET IsHidden = CASE WHEN IsHidden = {db.True} THEN {db.False} ELSE {db.True} END WHERE Id = @Id;", new { Id = id });
        return Ok(new { message = "Đã cập nhật hiển thị bài viết." });
    }

    [HttpPost("forum/posts/{id:int}/toggle-pin")]
    public async Task<IActionResult> TogglePinPost(int id)
    {
        using var conn = db.CreateConnection();
        await conn.ExecuteAsync($"UPDATE dbo.ForumPosts SET IsPinned = CASE WHEN IsPinned = {db.True} THEN {db.False} ELSE {db.True} END WHERE Id = @Id;", new { Id = id });
        return Ok(new { message = "Đã cập nhật ghim bài viết." });
    }

    [HttpGet("reviews")]
    public async Task<IActionResult> GetAllReviews()
    {
        using var conn = db.CreateConnection();
        return Ok(await conn.QueryAsync<dynamic>(@"
            SELECT r.Id AS ""id"", r.Rating AS ""rating"", r.Comment AS ""comment"", r.IsHidden AS ""isHidden"", r.CreatedAt AS ""createdAt"",
                   u.FullName AS ""studentName"", c.Title AS ""courseTitle""
            FROM dbo.Reviews r JOIN dbo.Users u ON r.UserId = u.Id JOIN dbo.Courses c ON r.CourseId = c.Id
            ORDER BY r.CreatedAt DESC;"));
    }

    [HttpPost("reviews/{id:int}/toggle-hide")]
    public async Task<IActionResult> ToggleHideReview(int id)
    {
        using var conn = db.CreateConnection();
        await conn.ExecuteAsync($"UPDATE dbo.Reviews SET IsHidden = CASE WHEN IsHidden = {db.True} THEN {db.False} ELSE {db.True} END WHERE Id = @Id;", new { Id = id });
        return Ok(new { message = "Đã cập nhật trạng thái đánh giá." });
    }

    [HttpDelete("qa/questions/{id:int}")]
    public async Task<IActionResult> DeleteQuestion(int id)
    {
        using var conn = db.CreateConnection();
        await conn.ExecuteAsync("DELETE FROM dbo.Questions WHERE Id = @Id;", new { Id = id });
        return Ok(new { message = "Đã xóa câu hỏi." });
    }
}
