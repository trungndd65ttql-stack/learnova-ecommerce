namespace NtuLearningHub.Api.Models;

public record RegisterRequest(string FullName, string Email, string Password, string? Phone);
public record LoginRequest(string Email, string Password);
public record ForgotPasswordRequest(string Email);
public record ResetPasswordRequest(string Token, string NewPassword);
public record UpdateProfileRequest(string FullName, string? Phone, string? Bio, string? AvatarUrl);
public record ChangePasswordRequest(string CurrentPassword, string NewPassword);

public record AddToCartRequest(int CourseId);
public record ApplyCouponRequest(string Code, int[]? CourseIds = null);
public record CheckoutRequest(string? CouponCode, string? Note, string? BankCode, int[]? CourseIds = null);

public record CreateVnPayRequest(int OrderId, string? BankCode);
public record SimulatorConfirmRequest(
    string TxnRef,
    string ResponseCode,
    string? BankCode,
    bool TamperHash = false
);

public record CreatePostRequest(int? CourseId, string Title, string Content);
public record UpdatePostRequest(string Title, string Content);
public record CreateCommentRequest(string Content, int? ParentCommentId);

public record CreateQuestionRequest(int CourseId, int? LessonId, string Title, string Content);
public record CreateAnswerRequest(string Content);

public record UpsertReviewRequest(int Rating, string Comment);

public record UpsertCourseRequest(
    int CategoryId,
    int? InstructorId,
    string Title,
    string ShortDescription,
    string Description,
    string ThumbnailUrl,
    string? PreviewVideoUrl,
    decimal Price,
    decimal? DiscountPrice,
    string Level,
    int TotalDurationMinutes,
    bool IsFeatured,
    bool IsBestseller,
    string Status
);

public record UpsertSectionRequest(int CourseId, string Title, int SortOrder);
public record UpsertLessonRequest(
    int SectionId,
    string Title,
    string ContentType,
    string? VideoUrl,
    string? ArticleContent,
    int DurationMinutes,
    bool IsPreview,
    int SortOrder
);

public record UpsertCategoryRequest(string Name, string Slug, string Icon, string? Description, int DisplayOrder);
public record UpsertCouponRequest(
    string Code,
    string? Description,
    string DiscountType,
    decimal DiscountValue,
    decimal MinOrderAmount,
    decimal? MaxDiscountAmount,
    int UsageLimit,
    DateTime ExpiresAt,
    bool IsActive
);
public record UpdateUserAdminRequest(int RoleId, bool IsActive, string FullName, string? Phone);
public record UpdateOrderStatusRequest(string Status);
