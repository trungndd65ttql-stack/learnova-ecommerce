using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NtuLearningHub.Api.Models;
using NtuLearningHub.Api.Services;

namespace NtuLearningHub.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(DbService db, SecurityService security) : ControllerBase
{
    private sealed class LoginUserRow
    {
        public int Id { get; set; }
        public string FullName { get; set; } = "";
        public string Email { get; set; } = "";
        public string PasswordHash { get; set; } = "";
        public string? Phone { get; set; }
        public string? AvatarUrl { get; set; }
        public string? Bio { get; set; }
        public bool IsActive { get; set; }
        public string RoleName { get; set; } = "";
        public int? InstructorId { get; set; }
    }

    private sealed class ResetTokenRow
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public DateTime ExpiresAt { get; set; }
        public DateTime? UsedAt { get; set; }
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.FullName) || string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
            return BadRequest(new { message = "Vui lòng nhập đầy đủ họ tên, email và mật khẩu." });
        if (req.Password.Length < 6)
            return BadRequest(new { message = "Mật khẩu phải có ít nhất 6 ký tự." });

        var email = req.Email.Trim().ToLowerInvariant();
        using var conn = db.CreateConnection();
        var exists = await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM dbo.Users WHERE Email = @Email", new { Email = email });
        if (exists > 0)
            return Conflict(new { message = "Email này đã được đăng ký tài khoản." });

        var studentRoleId = await conn.ExecuteScalarAsync<int>("SELECT Id FROM dbo.Roles WHERE Name = 'Student'");
        var hash = SecurityService.HashPassword(req.Password);
        var userId = await db.InsertIdAsync(
            conn,
            "INSERT INTO dbo.Users (RoleId, FullName, Email, PasswordHash, Phone, AvatarUrl)",
            "VALUES (@RoleId, @FullName, @Email, @Hash, @Phone, '/images/avatars/student-1.svg')",
            new { RoleId = studentRoleId, FullName = req.FullName.Trim(), Email = email, Hash = hash, Phone = req.Phone?.Trim() });

        var token = security.GenerateJwtToken(userId, email, req.FullName.Trim(), "Student");
        return Ok(new
        {
            token,
            user = new { id = userId, fullName = req.FullName.Trim(), email, role = "Student", avatarUrl = "/images/avatars/student-1.svg" }
        });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
            return BadRequest(new { message = "Vui lòng nhập email và mật khẩu." });

        using var conn = db.CreateConnection();
        var user = await conn.QueryFirstOrDefaultAsync<LoginUserRow>(@"
            SELECT u.Id, u.FullName, u.Email, u.PasswordHash, u.Phone, u.AvatarUrl, u.Bio, u.IsActive,
                   r.Name AS RoleName, i.Id AS InstructorId
            FROM dbo.Users u
            JOIN dbo.Roles r ON u.RoleId = r.Id
            LEFT JOIN dbo.Instructors i ON i.UserId = u.Id
            WHERE u.Email = @Email;",
            new { Email = req.Email.Trim().ToLowerInvariant() });

        if (user is null || !SecurityService.VerifyPassword(req.Password, user.PasswordHash))
            return Unauthorized(new { message = "Email hoặc mật khẩu không chính xác." });

        if (!user.IsActive)
            return StatusCode(403, new { message = "Tài khoản của bạn đang bị khóa. Vui lòng liên hệ quản trị viên." });

        var token = security.GenerateJwtToken(user.Id, user.Email, user.FullName, user.RoleName, user.InstructorId);

        return Ok(new
        {
            token,
            user = new
            {
                id = user.Id,
                fullName = user.FullName,
                email = user.Email,
                phone = user.Phone,
                avatarUrl = user.AvatarUrl,
                bio = user.Bio,
                role = user.RoleName,
                instructorId = user.InstructorId
            }
        });
    }

    [HttpPost("logout")]
    public IActionResult Logout() => Ok(new { message = "Đăng xuất thành công." });

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Email))
            return BadRequest(new { message = "Vui lòng nhập email." });

        using var conn = db.CreateConnection();
        var userId = await conn.QueryFirstOrDefaultAsync<int?>(
            "SELECT Id FROM dbo.Users WHERE Email = @Email",
            new { Email = req.Email.Trim().ToLowerInvariant() });

        if (userId is null)
            return Ok(new { message = "Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được tạo." });

        var resetToken = SecurityService.GenerateSecureToken(24);
        await conn.ExecuteAsync(@"
            INSERT INTO dbo.PasswordResetTokens (UserId, Token, ExpiresAt)
            VALUES (@UserId, @Token, @ExpiresAt);",
            new { UserId = userId.Value, Token = resetToken, ExpiresAt = DateTime.UtcNow.AddMinutes(30) });

        return Ok(new
        {
            message = "Yêu cầu đặt lại mật khẩu đã được ghi nhận (hiệu lực 30 phút).",
            demoResetToken = resetToken
        });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Token) || string.IsNullOrWhiteSpace(req.NewPassword) || req.NewPassword.Length < 6)
            return BadRequest(new { message = "Mã xác thực không hợp lệ hoặc mật khẩu mới dưới 6 ký tự." });

        using var conn = db.CreateConnection();
        var record = await conn.QueryFirstOrDefaultAsync<ResetTokenRow>(@"
            SELECT Id, UserId, ExpiresAt, UsedAt
            FROM dbo.PasswordResetTokens
            WHERE Token = @Token;",
            new { Token = req.Token.Trim() });

        if (record is null || record.UsedAt != null || record.ExpiresAt < DateTime.UtcNow)
            return BadRequest(new { message = "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn." });

        var newHash = SecurityService.HashPassword(req.NewPassword);
        await conn.ExecuteAsync($"UPDATE dbo.Users SET PasswordHash = @Hash, UpdatedAt = {db.UtcNow} WHERE Id = @UserId;",
            new { Hash = newHash, UserId = record.UserId });
        await conn.ExecuteAsync($"UPDATE dbo.PasswordResetTokens SET UsedAt = {db.UtcNow} WHERE Id = @Id;",
            new { Id = record.Id });

        return Ok(new { message = "Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới." });
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        using var conn = db.CreateConnection();
        var user = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT u.Id AS ""id"", u.FullName AS ""fullName"", u.Email AS ""email"", u.Phone AS ""phone"",
                   u.AvatarUrl AS ""avatarUrl"", u.Bio AS ""bio"", r.Name AS ""role"", i.Id AS ""instructorId""
            FROM dbo.Users u
            JOIN dbo.Roles r ON u.RoleId = r.Id
            LEFT JOIN dbo.Instructors i ON i.UserId = u.Id
            WHERE u.Id = @Id;",
            new { Id = userId.Value });

        return user is null ? NotFound() : Ok(user);
    }

    [Authorize]
    [HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest req)
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();
        if (string.IsNullOrWhiteSpace(req.FullName))
            return BadRequest(new { message = "Họ và tên không được để trống." });

        using var conn = db.CreateConnection();
        await conn.ExecuteAsync($@"
            UPDATE dbo.Users
            SET FullName = @FullName, Phone = @Phone, Bio = @Bio,
                AvatarUrl = COALESCE(NULLIF(@AvatarUrl, ''), AvatarUrl),
                UpdatedAt = {db.UtcNow}
            WHERE Id = @Id;",
            new { Id = userId.Value, FullName = req.FullName.Trim(), Phone = req.Phone?.Trim(), Bio = req.Bio?.Trim(), AvatarUrl = req.AvatarUrl?.Trim() });

        return Ok(new { message = "Cập nhật thông tin cá nhân thành công." });
    }

    [Authorize]
    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest req)
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();
        if (string.IsNullOrWhiteSpace(req.NewPassword) || req.NewPassword.Length < 6)
            return BadRequest(new { message = "Mật khẩu mới phải có ít nhất 6 ký tự." });

        using var conn = db.CreateConnection();
        var currentHash = await conn.ExecuteScalarAsync<string?>("SELECT PasswordHash FROM dbo.Users WHERE Id = @Id", new { Id = userId.Value });
        if (currentHash is null || !SecurityService.VerifyPassword(req.CurrentPassword, currentHash))
            return BadRequest(new { message = "Mật khẩu hiện tại không chính xác." });

        await conn.ExecuteAsync($"UPDATE dbo.Users SET PasswordHash = @Hash, UpdatedAt = {db.UtcNow} WHERE Id = @Id",
            new { Hash = SecurityService.HashPassword(req.NewPassword), Id = userId.Value });

        return Ok(new { message = "Đổi mật khẩu thành công." });
    }
}
