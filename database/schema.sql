-- ============================================================================
-- NTU LEARNING HUB - SQL SERVER DATABASE SCHEMA
-- Sinh vien: Nguyen Dang Duc Trung - MSSV: 65134009 - Lop: 65.TTQL-2
-- ============================================================================

IF DB_ID('NTU_Learning_Hub') IS NULL
BEGIN
    CREATE DATABASE NTU_Learning_Hub;
END
GO

USE NTU_Learning_Hub;
GO

-- 1. Roles
IF OBJECT_ID('dbo.Roles', 'U') IS NULL
CREATE TABLE dbo.Roles (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(50) NOT NULL UNIQUE,
    DisplayName NVARCHAR(100) NOT NULL,
    Description NVARCHAR(255) NULL
);
GO

-- 2. Users
IF OBJECT_ID('dbo.Users', 'U') IS NULL
CREATE TABLE dbo.Users (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    RoleId INT NOT NULL FOREIGN KEY REFERENCES dbo.Roles(Id),
    FullName NVARCHAR(150) NOT NULL,
    Email NVARCHAR(150) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(500) NOT NULL,
    Phone NVARCHAR(30) NULL,
    AvatarUrl NVARCHAR(500) NULL,
    Bio NVARCHAR(1000) NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 3. PasswordResetTokens
IF OBJECT_ID('dbo.PasswordResetTokens', 'U') IS NULL
CREATE TABLE dbo.PasswordResetTokens (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(Id) ON DELETE CASCADE,
    Token NVARCHAR(128) NOT NULL UNIQUE,
    ExpiresAt DATETIME2 NOT NULL,
    UsedAt DATETIME2 NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 4. Instructors
IF OBJECT_ID('dbo.Instructors', 'U') IS NULL
CREATE TABLE dbo.Instructors (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL UNIQUE FOREIGN KEY REFERENCES dbo.Users(Id) ON DELETE CASCADE,
    Headline NVARCHAR(200) NOT NULL,
    Expertise NVARCHAR(255) NOT NULL,
    ExperienceYears INT NOT NULL DEFAULT 1,
    Bio NVARCHAR(2000) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 5. Categories
IF OBJECT_ID('dbo.Categories', 'U') IS NULL
CREATE TABLE dbo.Categories (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(120) NOT NULL,
    Slug NVARCHAR(120) NOT NULL UNIQUE,
    Icon NVARCHAR(50) NOT NULL DEFAULT 'BookOpen',
    Description NVARCHAR(500) NULL,
    DisplayOrder INT NOT NULL DEFAULT 0
);
GO

-- 6. Courses
IF OBJECT_ID('dbo.Courses', 'U') IS NULL
CREATE TABLE dbo.Courses (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    CategoryId INT NOT NULL FOREIGN KEY REFERENCES dbo.Categories(Id),
    InstructorId INT NOT NULL FOREIGN KEY REFERENCES dbo.Instructors(Id),
    Title NVARCHAR(250) NOT NULL,
    Slug NVARCHAR(250) NOT NULL UNIQUE,
    ShortDescription NVARCHAR(500) NOT NULL,
    Description NVARCHAR(MAX) NOT NULL,
    ThumbnailUrl NVARCHAR(500) NOT NULL,
    PreviewVideoUrl NVARCHAR(500) NULL,
    Price DECIMAL(18,0) NOT NULL CHECK (Price >= 0),
    DiscountPrice DECIMAL(18,0) NULL CHECK (DiscountPrice IS NULL OR DiscountPrice >= 0),
    Level NVARCHAR(50) NOT NULL, -- Co ban, Trung cap, Nang cao, Tat ca trinh do
    Language NVARCHAR(50) NOT NULL DEFAULT N'Tiếng Việt',
    TotalDurationMinutes INT NOT NULL DEFAULT 0,
    IsFeatured BIT NOT NULL DEFAULT 0,
    IsBestseller BIT NOT NULL DEFAULT 0,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Published', -- Published, Draft, Archived
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 7. CourseSections
IF OBJECT_ID('dbo.CourseSections', 'U') IS NULL
CREATE TABLE dbo.CourseSections (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    CourseId INT NOT NULL FOREIGN KEY REFERENCES dbo.Courses(Id) ON DELETE CASCADE,
    Title NVARCHAR(250) NOT NULL,
    SortOrder INT NOT NULL DEFAULT 1
);
GO

-- 8. Lessons
IF OBJECT_ID('dbo.Lessons', 'U') IS NULL
CREATE TABLE dbo.Lessons (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    SectionId INT NOT NULL FOREIGN KEY REFERENCES dbo.CourseSections(Id) ON DELETE CASCADE,
    Title NVARCHAR(250) NOT NULL,
    ContentType NVARCHAR(20) NOT NULL DEFAULT 'video', -- video | article
    VideoUrl NVARCHAR(500) NULL,
    ArticleContent NVARCHAR(MAX) NULL,
    DurationMinutes INT NOT NULL DEFAULT 10,
    IsPreview BIT NOT NULL DEFAULT 0,
    SortOrder INT NOT NULL DEFAULT 1
);
GO

-- 9. Cart
IF OBJECT_ID('dbo.Cart', 'U') IS NULL
CREATE TABLE dbo.Cart (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL UNIQUE FOREIGN KEY REFERENCES dbo.Users(Id) ON DELETE CASCADE,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 10. CartItems
IF OBJECT_ID('dbo.CartItems', 'U') IS NULL
CREATE TABLE dbo.CartItems (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    CartId INT NOT NULL FOREIGN KEY REFERENCES dbo.Cart(Id) ON DELETE CASCADE,
    CourseId INT NOT NULL FOREIGN KEY REFERENCES dbo.Courses(Id) ON DELETE CASCADE,
    AddedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_CartItems_Cart_Course UNIQUE (CartId, CourseId)
);
GO

-- 11. Coupons
IF OBJECT_ID('dbo.Coupons', 'U') IS NULL
CREATE TABLE dbo.Coupons (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Code NVARCHAR(50) NOT NULL UNIQUE,
    Description NVARCHAR(255) NULL,
    DiscountType NVARCHAR(20) NOT NULL, -- Percent | Fixed
    DiscountValue DECIMAL(18,0) NOT NULL CHECK (DiscountValue > 0),
    MinOrderAmount DECIMAL(18,0) NOT NULL DEFAULT 0,
    MaxDiscountAmount DECIMAL(18,0) NULL,
    UsageLimit INT NOT NULL DEFAULT 100,
    UsedCount INT NOT NULL DEFAULT 0,
    ExpiresAt DATETIME2 NOT NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 12. Orders
IF OBJECT_ID('dbo.Orders', 'U') IS NULL
CREATE TABLE dbo.Orders (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    OrderCode NVARCHAR(50) NOT NULL UNIQUE,
    UserId INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(Id),
    CouponId INT NULL FOREIGN KEY REFERENCES dbo.Coupons(Id),
    SubTotal DECIMAL(18,0) NOT NULL,
    DiscountAmount DECIMAL(18,0) NOT NULL DEFAULT 0,
    TotalAmount DECIMAL(18,0) NOT NULL,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Pending', -- Pending | Paid | Failed | Cancelled
    PaymentMethod NVARCHAR(50) NOT NULL DEFAULT 'VNPay',
    Note NVARCHAR(500) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    PaidAt DATETIME2 NULL
);
GO

-- 13. OrderDetails
IF OBJECT_ID('dbo.OrderDetails', 'U') IS NULL
CREATE TABLE dbo.OrderDetails (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    OrderId INT NOT NULL FOREIGN KEY REFERENCES dbo.Orders(Id) ON DELETE CASCADE,
    CourseId INT NOT NULL FOREIGN KEY REFERENCES dbo.Courses(Id),
    CourseTitle NVARCHAR(250) NOT NULL,
    UnitPrice DECIMAL(18,0) NOT NULL
);
GO

-- 14. Payments
IF OBJECT_ID('dbo.Payments', 'U') IS NULL
CREATE TABLE dbo.Payments (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    OrderId INT NOT NULL FOREIGN KEY REFERENCES dbo.Orders(Id) ON DELETE CASCADE,
    TxnRef NVARCHAR(64) NOT NULL UNIQUE,
    Gateway NVARCHAR(40) NOT NULL, -- VNPay | VNPaySimulator
    BankCode NVARCHAR(30) NULL,
    Amount DECIMAL(18,0) NOT NULL,
    TransactionNo NVARCHAR(64) NULL,
    ResponseCode NVARCHAR(20) NULL,
    TransactionStatus NVARCHAR(20) NULL,
    SecureHash NVARCHAR(256) NULL,
    RawPayload NVARCHAR(MAX) NULL,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Pending', -- Pending | Success | Failed | Cancelled
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    VerifiedAt DATETIME2 NULL
);
GO

-- 15. Enrollments
IF OBJECT_ID('dbo.Enrollments', 'U') IS NULL
CREATE TABLE dbo.Enrollments (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(Id),
    CourseId INT NOT NULL FOREIGN KEY REFERENCES dbo.Courses(Id),
    OrderId INT NULL FOREIGN KEY REFERENCES dbo.Orders(Id),
    EnrolledAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_Enrollments_User_Course UNIQUE (UserId, CourseId)
);
GO

-- 16. LearningProgress
IF OBJECT_ID('dbo.LearningProgress', 'U') IS NULL
CREATE TABLE dbo.LearningProgress (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(Id) ON DELETE CASCADE,
    CourseId INT NOT NULL FOREIGN KEY REFERENCES dbo.Courses(Id) ON DELETE NO ACTION,
    LessonId INT NOT NULL FOREIGN KEY REFERENCES dbo.Lessons(Id) ON DELETE NO ACTION,
    IsCompleted BIT NOT NULL DEFAULT 1,
    CompletedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_LearningProgress_User_Lesson UNIQUE (UserId, LessonId)
);
GO

-- 17. ForumPosts
IF OBJECT_ID('dbo.ForumPosts', 'U') IS NULL
CREATE TABLE dbo.ForumPosts (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    CourseId INT NULL FOREIGN KEY REFERENCES dbo.Courses(Id) ON DELETE SET NULL,
    UserId INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(Id),
    Title NVARCHAR(250) NOT NULL,
    Content NVARCHAR(MAX) NOT NULL,
    ViewCount INT NOT NULL DEFAULT 0,
    IsPinned BIT NOT NULL DEFAULT 0,
    IsHidden BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 18. ForumComments
IF OBJECT_ID('dbo.ForumComments', 'U') IS NULL
CREATE TABLE dbo.ForumComments (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    PostId INT NOT NULL FOREIGN KEY REFERENCES dbo.ForumPosts(Id) ON DELETE CASCADE,
    UserId INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(Id),
    ParentCommentId INT NULL FOREIGN KEY REFERENCES dbo.ForumComments(Id),
    Content NVARCHAR(MAX) NOT NULL,
    IsHidden BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 19. Questions (Q&A per course)
IF OBJECT_ID('dbo.Questions', 'U') IS NULL
CREATE TABLE dbo.Questions (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    CourseId INT NOT NULL FOREIGN KEY REFERENCES dbo.Courses(Id) ON DELETE CASCADE,
    LessonId INT NULL FOREIGN KEY REFERENCES dbo.Lessons(Id),
    UserId INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(Id),
    Title NVARCHAR(250) NOT NULL,
    Content NVARCHAR(MAX) NOT NULL,
    IsResolved BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 20. Answers
IF OBJECT_ID('dbo.Answers', 'U') IS NULL
CREATE TABLE dbo.Answers (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    QuestionId INT NOT NULL FOREIGN KEY REFERENCES dbo.Questions(Id) ON DELETE CASCADE,
    UserId INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(Id),
    Content NVARCHAR(MAX) NOT NULL,
    IsHelpful BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 21. Reviews
IF OBJECT_ID('dbo.Reviews', 'U') IS NULL
CREATE TABLE dbo.Reviews (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    CourseId INT NOT NULL FOREIGN KEY REFERENCES dbo.Courses(Id) ON DELETE CASCADE,
    UserId INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(Id),
    Rating INT NOT NULL CHECK (Rating BETWEEN 1 AND 5),
    Comment NVARCHAR(2000) NOT NULL,
    IsHidden BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_Reviews_User_Course UNIQUE (UserId, CourseId)
);
GO

-- 22. Notifications
IF OBJECT_ID('dbo.Notifications', 'U') IS NULL
CREATE TABLE dbo.Notifications (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(Id) ON DELETE CASCADE,
    Title NVARCHAR(200) NOT NULL,
    Message NVARCHAR(500) NOT NULL,
    Link NVARCHAR(300) NULL,
    IsRead BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- Useful Indexes
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Courses_Category_Status')
    CREATE INDEX IX_Courses_Category_Status ON dbo.Courses(CategoryId, Status);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Orders_User_CreatedAt')
    CREATE INDEX IX_Orders_User_CreatedAt ON dbo.Orders(UserId, CreatedAt DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ForumPosts_Course_CreatedAt')
    CREATE INDEX IX_ForumPosts_Course_CreatedAt ON dbo.ForumPosts(CourseId, CreatedAt DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Questions_Course_Resolved')
    CREATE INDEX IX_Questions_Course_Resolved ON dbo.Questions(CourseId, IsResolved);
GO
