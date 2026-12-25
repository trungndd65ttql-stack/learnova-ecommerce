using Dapper;

namespace NtuLearningHub.Api.Services;

public class DatabaseSeeder(DbService db, ILogger<DatabaseSeeder> logger)
{
    public async Task InitializeAsync()
    {
        using var conn = db.CreateConnection();
        conn.Open();

        if (db.IsPostgres)
        {
            await EnsurePostgresSchemaAsync(conn);
        }

        var roleCount = await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM dbo.Roles");
        if (roleCount > 0)
        {
            var userCount = await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM dbo.Users");
            if (userCount > 0) return;
        }

        logger.LogInformation("Seeding initial Vietnamese sample data for Learnova...");

        if (roleCount == 0)
        {
            await conn.ExecuteAsync(@"
                INSERT INTO dbo.Roles (Name, DisplayName, Description) VALUES
                ('Admin', 'Quản trị viên', 'Toàn quyền quản lý hệ thống, người dùng, khóa học, giao dịch và kiểm duyệt'),
                ('Instructor', 'Giảng viên', 'Quản lý khóa học, bài giảng, học viên và giải đáp Q&A'),
                ('Student', 'Học viên', 'Mua khóa học, học tập, thảo luận diễn đàn, hỏi đáp và đánh giá');");
        }

        var adminRoleId = await conn.ExecuteScalarAsync<int>("SELECT Id FROM dbo.Roles WHERE Name = 'Admin'");
        var instructorRoleId = await conn.ExecuteScalarAsync<int>("SELECT Id FROM dbo.Roles WHERE Name = 'Instructor'");
        var studentRoleId = await conn.ExecuteScalarAsync<int>("SELECT Id FROM dbo.Roles WHERE Name = 'Student'");

        var adminHash = SecurityService.HashPassword("Admin@123");
        var instHash = SecurityService.HashPassword("Instructor@123");
        var studHash = SecurityService.HashPassword("Student@123");

        var adminId = await db.InsertIdAsync(
            conn,
            "INSERT INTO dbo.Users (RoleId, FullName, Email, PasswordHash, Phone, AvatarUrl, Bio)",
            "VALUES (@RoleId, @Name, @Email, @Hash, '0905123456', '/images/avatars/admin.svg', @Bio)",
            new
            {
                RoleId = adminRoleId,
                Name = "Nguyễn Đặng Đức Trung (Admin)",
                Email = "admin@ntulearning.edu.vn",
                Hash = adminHash,
                Bio = "Quản trị viên hệ thống Learnova - Trường Đại học Nha Trang."
            });

        var instructorProfiles = new[]
        {
            (Name: "TS. Trần Minh Hoàng", Email: "giangvien1@ntulearning.edu.vn", Headline: "Tiến sĩ Thương mại điện tử & Hệ thống thông tin", Expertise: "Thương mại điện tử, Chuyển đổi số, Thanh toán điện tử", Years: 12, Bio: "Giảng viên khoa Công nghệ thông tin & Kinh tế số với 12 năm giảng dạy và tư vấn triển khai hệ thống TMĐT doanh nghiệp."),
            (Name: "ThS. Lê Thị Thảo Vy", Email: "giangvien2@ntulearning.edu.vn", Headline: "Chuyên gia Digital Marketing & Growth", Expertise: "SEO, Google Ads, TikTok Shop, Content Marketing", Years: 8, Bio: "Nguyên Performance Marketing Lead tại các thương hiệu bán lẻ lớn, chuyên đào tạo chiến lược tăng trưởng thực chiến."),
            (Name: "ThS. Phạm Quốc Bảo", Email: "giangvien3@ntulearning.edu.vn", Headline: "Senior Full-Stack Engineer & Kiến trúc Web", Expertise: "React, Node.js, ASP.NET Core, SQL Server", Years: 10, Bio: "Kỹ sư phần mềm cao cấp chuyên xây dựng nền tảng SaaS và hệ thống web hiệu năng cao."),
            (Name: "ThS. Nguyễn Ngọc Khánh Linh", Email: "giangvien4@ntulearning.edu.vn", Headline: "Lead Data Analyst & Chuyên gia Power BI", Expertise: "SQL, Python, Power BI, Data Storytelling", Years: 7, Bio: "Chuyên gia phân tích dữ liệu kinh doanh, cố vấn xây dựng hệ thống Dashboard BI cho doanh nghiệp."),
            (Name: "ThS. Võ Đình Nam", Email: "giangvien5@ntulearning.edu.vn", Headline: "Giảng viên Tiếng Anh & Thiết kế truyền thông", Expertise: "IELTS, Tiếng Anh thương mại, Figma, UI/UX & Đồ họa", Years: 9, Bio: "Đào tạo giao tiếp tiếng Anh chuyên ngành kinh tế - CNTT và thiết kế thương hiệu số.")
        };

        var instructorIds = new List<int>();
        var instructorUserIds = new List<int>();
        for (int i = 0; i < instructorProfiles.Length; i++)
        {
            var p = instructorProfiles[i];
            var uid = await db.InsertIdAsync(
                conn,
                "INSERT INTO dbo.Users (RoleId, FullName, Email, PasswordHash, Phone, AvatarUrl, Bio)",
                "VALUES (@RoleId, @Name, @Email, @Hash, @Phone, @Avatar, @Bio)",
                new { RoleId = instructorRoleId, p.Name, p.Email, Hash = instHash, Phone = $"091400010{i + 1}", Avatar = $"/images/avatars/inst-{i + 1}.svg", p.Bio });
            instructorUserIds.Add(uid);

            var iid = await db.InsertIdAsync(
                conn,
                "INSERT INTO dbo.Instructors (UserId, Headline, Expertise, ExperienceYears, Bio)",
                "VALUES (@UserId, @Headline, @Expertise, @Years, @Bio)",
                new { UserId = uid, p.Headline, p.Expertise, p.Years, p.Bio });
            instructorIds.Add(iid);
        }

        var studentNames = new[]
        {
            "Nguyễn Đặng Đức Trung", "Trần Quốc Huy", "Lê Hoàng Yến", "Phạm Gia Bảo", "Huỳnh Thị Ngọc Trâm",
            "Đặng Văn Khoa", "Vũ Thị Thanh Tú", "Bùi Nhật Minh", "Ngô Phương Thảo", "Dương Tấn Phát"
        };
        var studentIds = new List<int>();
        for (int i = 0; i < studentNames.Length; i++)
        {
            var sid = await db.InsertIdAsync(
                conn,
                "INSERT INTO dbo.Users (RoleId, FullName, Email, PasswordHash, Phone, AvatarUrl, Bio)",
                "VALUES (@RoleId, @Name, @Email, @Hash, @Phone, @Avatar, @Bio)",
                new
                {
                    RoleId = studentRoleId,
                    Name = studentNames[i],
                    Email = $"sinhvien{i + 1}@ntulearning.edu.vn",
                    Hash = studHash,
                    Phone = $"09871110{i + 10}",
                    Avatar = $"/images/avatars/student-{(i % 5) + 1}.svg",
                    Bio = "Sinh viên Đại học Nha Trang đam mê công nghệ, quản trị và thương mại điện tử."
                });
            studentIds.Add(sid);
        }

        var categories = new[]
        {
            (Name: "Thương mại điện tử", Slug: "thuong-mai-dien-tu", Icon: "ShoppingBag", Desc: "Vận hành sàn TMĐT, thanh toán điện tử và mô hình kinh doanh số"),
            (Name: "Marketing Digital", Slug: "marketing-digital", Icon: "Megaphone", Desc: "SEO, Google Ads, Facebook/TikTok Ads và chiến lược nội dung"),
            (Name: "Lập trình Web", Slug: "lap-trinh-web", Icon: "Code2", Desc: "Xây dựng ứng dụng web hiện đại với React, ASP.NET Core và SQL"),
            (Name: "Phân tích dữ liệu", Slug: "phan-tich-du-lieu", Icon: "Database", Desc: "SQL, Python, thống kê ứng dụng và khai phá dữ liệu doanh nghiệp"),
            (Name: "Power BI", Slug: "power-bi", Icon: "BarChart3", Desc: "Xây dựng báo cáo tương tác, DAX và mô hình hóa dữ liệu BI"),
            (Name: "Quản trị kinh doanh", Slug: "quan-tri-kinh-doanh", Icon: "Briefcase", Desc: "Quản trị chiến lược, tài chính, chuỗi cung ứng và vận hành"),
            (Name: "Tiếng Anh", Slug: "tieng-anh", Icon: "Languages", Desc: "Tiếng Anh thương mại, TOEIC, IELTS và giao tiếp công sở"),
            (Name: "Thiết kế đồ họa", Slug: "thiet-ke-do-hoa", Icon: "Palette", Desc: "Figma UI/UX, Photoshop, Illustrator và thiết kế nhận diện thương hiệu")
        };

        var catIds = new Dictionary<string, int>();
        for (int i = 0; i < categories.Length; i++)
        {
            var c = categories[i];
            var cid = await db.InsertIdAsync(
                conn,
                "INSERT INTO dbo.Categories (Name, Slug, Icon, Description, DisplayOrder)",
                "VALUES (@Name, @Slug, @Icon, @Desc, @Order)",
                new { c.Name, c.Slug, c.Icon, c.Desc, Order = i + 1 });
            catIds[c.Slug] = cid;
        }

        var courseSpecs = new[]
        {
            (Cat: "thuong-mai-dien-tu", Inst: 0, Title: "Xây dựng và Vận hành Hệ thống Thương mại Điện tử Toàn diện", Slug: "xay-dung-van-hanh-tmdt-toan-dien", Short: "Từ mô hình B2C/B2B, quản lý đơn hàng đến tích hợp cổng thanh toán liên ngân hàng VNPay.", Price: 1200000m, Disc: (decimal?)799000m, Level: "Trung cấp", Dur: 480, Feat: true, Best: true),
            (Cat: "thuong-mai-dien-tu", Inst: 0, Title: "Bảo mật Giao dịch & Tích hợp Thanh toán Điện tử Thực chiến", Slug: "bao-mat-giao-dich-thanh-toan-dien-tu", Short: "Tìm hiểu quy chuẩn HMAC-SHA512, IPN, chống giả mạo đơn hàng và đối soát ngân hàng.", Price: 950000m, Disc: (decimal?)590000m, Level: "Nâng cao", Dur: 360, Feat: true, Best: false),
            (Cat: "thuong-mai-dien-tu", Inst: 1, Title: "Kinh doanh Đa kênh Omnichannel trên Shopee, TikTok Shop & Website", Slug: "kinh-doanh-da-kenh-omnichannel", Short: "Chiến lược tối ưu gian hàng, quản trị tồn kho tập trung và tăng tỷ lệ chuyển đổi.", Price: 850000m, Disc: (decimal?)549000m, Level: "Cơ bản", Dur: 320, Feat: false, Best: true),

            (Cat: "marketing-digital", Inst: 1, Title: "Digital Marketing Thực chiến từ A đến Z cho Doanh nghiệp SME", Slug: "digital-marketing-thuc-chien-a-z", Short: "Xây dựng phễu khách hàng, lập kế hoạch media và đo lường ROI từng chiến dịch.", Price: 1100000m, Disc: (decimal?)699000m, Level: "Cơ bản", Dur: 450, Feat: true, Best: true),
            (Cat: "marketing-digital", Inst: 1, Title: "SEO Tổng thể & Google Analytics 4: Đưa Website lên Top Bền vững", Slug: "seo-tong-the-va-ga4", Short: "Nghiên cứu từ khóa, Technical SEO, tối ưu nội dung và đọc báo cáo GA4 chuyên sâu.", Price: 890000m, Disc: (decimal?)550000m, Level: "Trung cấp", Dur: 340, Feat: false, Best: false),
            (Cat: "marketing-digital", Inst: 1, Title: "Content Marketing & Xây dựng Thương hiệu Cá nhân trên Mạng xã hội", Slug: "content-marketing-thuong-hieu", Short: "Kỹ thuật viết bài thuyết phục, lịch nội dung đa nền tảng và tăng tương tác tự nhiên.", Price: 650000m, Disc: (decimal?)399000m, Level: "Cơ bản", Dur: 260, Feat: false, Best: false),

            (Cat: "lap-trinh-web", Inst: 2, Title: "Lập trình Web Full-Stack với React, ASP.NET Core và SQL Server", Slug: "lap-trinh-web-fullstack-react-dotnet-sql", Short: "Tự tay xây dựng ứng dụng web thương mại điện tử hoàn chỉnh với kiến trúc REST API.", Price: 1490000m, Disc: (decimal?)899000m, Level: "Trung cấp", Dur: 640, Feat: true, Best: true),
            (Cat: "lap-trinh-web", Inst: 2, Title: "JavaScript Hiện đại (ES6+) & ReactJS từ Cơ bản đến Thực chiến", Slug: "javascript-es6-va-reactjs-thuc-chien", Short: "Làm chủ Hook, State Management, gọi API bất đồng bộ và tối ưu giao diện Responsive.", Price: 990000m, Disc: (decimal?)649000m, Level: "Cơ bản", Dur: 420, Feat: false, Best: true),
            (Cat: "lap-trinh-web", Inst: 2, Title: "Thiết kế API Bảo mật với JWT, Phân quyền RBAC và Chống tấn công Web", Slug: "thiet-ke-api-bao-mat-jwt-rbac", Short: "Thực hành phòng chống SQL Injection, XSS, CSRF và bảo vệ endpoint theo vai trò.", Price: 1050000m, Disc: (decimal?)690000m, Level: "Nâng cao", Dur: 380, Feat: false, Best: false),

            (Cat: "phan-tich-du-lieu", Inst: 3, Title: "SQL Server Chuyên sâu cho Phân tích Dữ liệu Kinh doanh", Slug: "sql-server-chuyen-sau-phan-tich-du-lieu", Short: "Truy vấn nâng cao, Window Functions, CTE, tối ưu chỉ mục và chuẩn bị dữ liệu báo cáo.", Price: 850000m, Disc: (decimal?)499000m, Level: "Cơ bản", Dur: 350, Feat: true, Best: true),
            (Cat: "phan-tich-du-lieu", Inst: 3, Title: "Phân tích Dữ liệu với Python, Pandas và Trực quan hóa Doanh thu", Slug: "phan-tich-du-lieu-python-pandas", Short: "Làm sạch dữ liệu bán hàng, phân khúc khách hàng RFM và dự báo xu hướng tiêu dùng.", Price: 1150000m, Disc: (decimal?)749000m, Level: "Trung cấp", Dur: 460, Feat: false, Best: false),
            (Cat: "phan-tich-du-lieu", Inst: 3, Title: "Nhập môn Khoa học Dữ liệu & Thống kê Ứng dụng trong Quản lý", Slug: "nhap-mon-khoa-hoc-du-lieu-thong-ke", Short: "Kiểm định giả thuyết, hồi quy tuyến tính và ra quyết định dựa trên dữ liệu thực tế.", Price: 0m, Disc: (decimal?)null, Level: "Cơ bản", Dur: 210, Feat: false, Best: false),

            (Cat: "power-bi", Inst: 3, Title: "Power BI Masterclass: Xây dựng Dashboard Điều hành Doanh nghiệp", Slug: "power-bi-masterclass-dashboard-doanh-nghiep", Short: "Kết nối đa nguồn dữ liệu, Power Query, Star Schema và thiết kế KPI Dashboard chuẩn mực.", Price: 1090000m, Disc: (decimal?)689000m, Level: "Trung cấp", Dur: 400, Feat: true, Best: true),
            (Cat: "power-bi", Inst: 3, Title: "Thành thạo Ngôn ngữ DAX & Data Modeling trong Power BI", Slug: "thanh-thao-dax-va-data-modeling", Short: "Làm chủ CALCULATE, Time Intelligence và tối ưu hiệu năng mô hình dữ liệu lớn.", Price: 920000m, Disc: (decimal?)580000m, Level: "Nâng cao", Dur: 310, Feat: false, Best: false),

            (Cat: "quan-tri-kinh-doanh", Inst: 0, Title: "Quản trị Hệ thống Thông tin Quản lý (MIS) & Chuyển đổi số", Slug: "quan-tri-he-thong-thong-tin-quan-ly-mis", Short: "Hoạch định ERP, CRM, quy trình BPMN và đánh giá hiệu quả đầu tư công nghệ.", Price: 880000m, Disc: (decimal?)540000m, Level: "Trung cấp", Dur: 330, Feat: false, Best: false),
            (Cat: "quan-tri-kinh-doanh", Inst: 0, Title: "Khởi sự Kinh doanh Số & Lập kế hoạch Tài chính Startup", Slug: "khoi-su-kinh-doanh-so-tai-chinh", Short: "Mô hình Business Model Canvas, Unit Economics, định giá sản phẩm và gọi vốn.", Price: 780000m, Disc: (decimal?)480000m, Level: "Cơ bản", Dur: 290, Feat: false, Best: false),

            (Cat: "tieng-anh", Inst: 4, Title: "Tiếng Anh Thương mại & Giao tiếp Công sở Toàn diện", Slug: "tieng-anh-thuong-mai-giao-tiep", Short: "Viết email chuyên nghiệp, thuyết trình dự án, đàm phán hợp đồng và phỏng vấn.", Price: 820000m, Disc: (decimal?)490000m, Level: "Cơ bản", Dur: 360, Feat: false, Best: true),
            (Cat: "tieng-anh", Inst: 4, Title: "Luyện thi TOEIC 750+ Cấp tốc: Chiến lược Nghe & Đọc hiểu", Slug: "luyen-thi-toeic-750-cap-toc", Short: "Hệ thống ngữ pháp trọng tâm, từ vựng kinh doanh và bộ đề mô phỏng sát đề thi thật.", Price: 950000m, Disc: (decimal?)590000m, Level: "Trung cấp", Dur: 410, Feat: false, Best: false),

            (Cat: "thiet-ke-do-hoa", Inst: 4, Title: "Thiết kế UI/UX Website & Mobile App Chuyên nghiệp với Figma", Slug: "thiet-ke-ui-ux-voi-figma", Short: "Design System, Auto Layout, Prototyping tương tác và bàn giao cho lập trình viên.", Price: 1050000m, Disc: (decimal?)650000m, Level: "Cơ bản", Dur: 390, Feat: true, Best: false),
            (Cat: "thiet-ke-do-hoa", Inst: 4, Title: "Thiết kế Ấn phẩm Truyền thông & Banner TMĐT với Canva & Illustrator", Slug: "thiet-ke-an-pham-truyen-thong-tmdt", Short: "Bố cục màu sắc, typography tiếng Việt và bộ banner quảng cáo tỷ lệ click cao.", Price: 690000m, Disc: (decimal?)420000m, Level: "Cơ bản", Dur: 270, Feat: false, Best: false)
        };

        var courseIds = new List<int>();
        var courseLessonMap = new Dictionary<int, List<int>>();
        var now = DateTime.UtcNow;

        for (int i = 0; i < courseSpecs.Length; i++)
        {
            var cs = courseSpecs[i];
            var longDesc = $@"Khóa học ""{cs.Title}"" được thiết kế bài bản dành riêng cho sinh viên khối ngành Thông tin quản lý, Kinh tế số và người đi làm muốn nâng cao năng lực thực chiến.

Bạn sẽ học được gì?
• Nắm vững tư duy hệ thống và quy trình chuẩn đang áp dụng tại doanh nghiệp.
• Thực hành trực tiếp trên các tình huống, dự án mô phỏng thực tế tại Việt Nam.
• Tiếp cận tài liệu, bài giảng chi tiết cùng hệ thống hỏi đáp (Q&A) được giảng viên hỗ trợ trực tiếp.
• Hoàn thành khóa học để làm nền tảng vững chắc cho đồ án, thực tập và tuyển dụng.";

            var cid = await db.InsertIdAsync(
                conn,
                @"INSERT INTO dbo.Courses (
                    CategoryId, InstructorId, Title, Slug, ShortDescription, Description,
                    ThumbnailUrl, PreviewVideoUrl, Price, DiscountPrice, Level, Language,
                    TotalDurationMinutes, IsFeatured, IsBestseller, Status, CreatedAt
                )",
                @"VALUES (
                    @CatId, @InstId, @Title, @Slug, @Short, @Desc,
                    @Thumb, @Preview, @Price, @Disc, @Level, 'Tiếng Việt',
                    @Dur, @Feat, @Best, 'Published', @CreatedAt
                )",
                new
                {
                    CatId = catIds[cs.Cat],
                    InstId = instructorIds[cs.Inst],
                    cs.Title,
                    cs.Slug,
                    cs.Short,
                    Desc = longDesc,
                    Thumb = $"/images/courses/{cs.Cat}.jpg",
                    Preview = "preview-demo",
                    cs.Price,
                    cs.Disc,
                    cs.Level,
                    cs.Dur,
                    cs.Feat,
                    cs.Best,
                    CreatedAt = now.AddDays(-(40 - i))
                });
            courseIds.Add(cid);
            courseLessonMap[cid] = new List<int>();

            var sec1Id = await db.InsertIdAsync(
                conn,
                "INSERT INTO dbo.CourseSections (CourseId, Title, SortOrder)",
                "VALUES (@CourseId, @Title, 1)",
                new { CourseId = cid, Title = "Chương 1: Tổng quan & Nền tảng cốt lõi" });

            var sec2Id = await db.InsertIdAsync(
                conn,
                "INSERT INTO dbo.CourseSections (CourseId, Title, SortOrder)",
                "VALUES (@CourseId, @Title, 2)",
                new { CourseId = cid, Title = "Chương 2: Thực hành triển khai & Tình huống thực tế" });

            var lessonsData = new[]
            {
                (Sec: sec1Id, Title: "Bài 1: Giới thiệu mục tiêu và lộ trình học tập", Type: "video", Dur: 12, Preview: true, Order: 1,
                 Body: $"Chào mừng bạn đến với khóa học {cs.Title}. Trong bài học mở đầu này, giảng viên sẽ trình bày cấu trúc chương trình, công cụ chuẩn bị và phương pháp học hiệu quả."),
                (Sec: sec1Id, Title: "Bài 2: Khái niệm trọng tâm và quy trình nghiệp vụ chuẩn", Type: "article", Dur: 18, Preview: true, Order: 2,
                 Body: $"Tài liệu chuyên đề phân tích mô hình kiến trúc, luồng dữ liệu nghiệp vụ và các tiêu chuẩn đánh giá chất lượng áp dụng cho {cs.Title}."),
                (Sec: sec1Id, Title: "Bài 3: Thiết lập môi trường & công cụ thực hành", Type: "video", Dur: 22, Preview: false, Order: 3,
                 Body: "Hướng dẫn từng bước cài đặt, cấu hình thông số chuẩn và kiểm tra kết nối trước khi bắt đầu xây dựng bài tập thực tế."),
                (Sec: sec2Id, Title: "Bài 4: Thực hành Case Study doanh nghiệp Việt Nam", Type: "video", Dur: 35, Preview: false, Order: 1,
                 Body: "Phân tích tình huống thực tế, xử lý dữ liệu đầu vào, kiểm thử quy trình và tối ưu trải nghiệm người dùng cuối."),
                (Sec: sec2Id, Title: "Bài 5: Tổng kết, kiểm tra bảo mật & hướng dẫn mở rộng", Type: "article", Dur: 25, Preview: false, Order: 2,
                 Body: "Checklist kiểm tra trước khi bàn giao, các lỗi thường gặp cần tránh và gợi ý đề tài phát triển nâng cao.")
            };

            foreach (var l in lessonsData)
            {
                var lid = await db.InsertIdAsync(
                    conn,
                    "INSERT INTO dbo.Lessons (SectionId, Title, ContentType, VideoUrl, ArticleContent, DurationMinutes, IsPreview, SortOrder)",
                    "VALUES (@Sec, @Title, @Type, @Video, @Body, @Dur, @Preview, @Order)",
                    new
                    {
                        l.Sec,
                        l.Title,
                        l.Type,
                        Video = l.Type == "video" ? $"lesson-video-{cid}-{l.Order}" : null,
                        l.Body,
                        l.Dur,
                        l.Preview,
                        l.Order
                    });
                courseLessonMap[cid].Add(lid);
            }
        }

        await conn.ExecuteAsync(@"
            INSERT INTO dbo.Coupons (Code, Description, DiscountType, DiscountValue, MinOrderAmount, MaxDiscountAmount, UsageLimit, UsedCount, ExpiresAt, IsActive) VALUES
            ('NTU2026', 'Ưu đãi chào mừng sinh viên ĐH Nha Trang - Giảm 15%', 'Percent', 15, 300000, 300000, 500, 12, @ExpFuture, @True),
            ('SINHVIEN20', 'Giảm 20% cho đơn hàng từ 500.000đ', 'Percent', 20, 500000, 400000, 200, 8, @ExpFuture, @True),
            ('GIAM100K', 'Giảm trực tiếp 100.000đ cho đơn từ 600.000đ', 'Fixed', 100000, 600000, NULL, 300, 5, @ExpFuture, @True),
            ('HETHAN2024', 'Mã thử nghiệm đã hết hạn', 'Percent', 30, 0, NULL, 50, 50, @ExpPast, @False);",
            new { ExpFuture = now.AddMonths(6), ExpPast = now.AddDays(-10), True = true, False = false });

        var couponId = await conn.ExecuteScalarAsync<int>("SELECT Id FROM dbo.Coupons WHERE Code = 'NTU2026'");

        var orderTemplates = new[]
        {
            (StudentIdx: 9, Courses: new[] { 0, 6 }, DaysAgo: 150, Bank: "NCB", Status: "Paid"),
            (StudentIdx: 1, Courses: new[] { 1, 9 }, DaysAgo: 120, Bank: "VCB", Status: "Paid"),
            (StudentIdx: 2, Courses: new[] { 3, 12 }, DaysAgo: 95, Bank: "BIDV", Status: "Paid"),
            (StudentIdx: 3, Courses: new[] { 0, 3, 18 }, DaysAgo: 70, Bank: "TCB", Status: "Paid"),
            (StudentIdx: 4, Courses: new[] { 6, 12 }, DaysAgo: 45, Bank: "MB", Status: "Paid"),
            (StudentIdx: 5, Courses: new[] { 2, 7 }, DaysAgo: 32, Bank: "NCB", Status: "Paid"),
            (StudentIdx: 6, Courses: new[] { 4, 16 }, DaysAgo: 18, Bank: "VCB", Status: "Paid"),
            (StudentIdx: 7, Courses: new[] { 0, 10 }, DaysAgo: 9, Bank: "BIDV", Status: "Paid"),
            (StudentIdx: 8, Courses: new[] { 13, 14 }, DaysAgo: 4, Bank: "TCB", Status: "Paid"),
            (StudentIdx: 9, Courses: new[] { 7 }, DaysAgo: 2, Bank: "NCB", Status: "Pending"),
            (StudentIdx: 8, Courses: new[] { 12 }, DaysAgo: 1, Bank: "NCB", Status: "Cancelled")
        };

        int orderSeq = 1;
        foreach (var ot in orderTemplates)
        {
            var uid = studentIds[ot.StudentIdx];
            decimal subTotal = 0;
            var pickedCourses = ot.Courses.Select(idx => (Id: courseIds[idx], Spec: courseSpecs[idx])).ToList();
            foreach (var pc in pickedCourses)
                subTotal += pc.Spec.Disc ?? pc.Spec.Price;

            decimal discount = ot.Status == "Paid" && orderSeq % 2 == 1 ? Math.Round(subTotal * 0.15m, 0) : 0;
            decimal total = Math.Max(0, subTotal - discount);
            var orderCode = $"NTU{now:yyyyMMdd}{orderSeq:D4}";
            var txnRef = $"TXN{now:yyyyMMdd}{orderSeq:D4}";
            var createdAt = now.AddDays(-ot.DaysAgo);
            DateTime? paidAt = ot.Status == "Paid" ? createdAt : null;

            var oid = await db.InsertIdAsync(
                conn,
                "INSERT INTO dbo.Orders (OrderCode, UserId, CouponId, SubTotal, DiscountAmount, TotalAmount, Status, PaymentMethod, Note, CreatedAt, PaidAt)",
                "VALUES (@OrderCode, @UserId, @CouponId, @SubTotal, @Discount, @Total, @Status, 'VNPay', 'Đơn hàng khóa học trực tuyến', @CreatedAt, @PaidAt)",
                new { OrderCode = orderCode, UserId = uid, CouponId = discount > 0 ? (int?)couponId : null, SubTotal = subTotal, Discount = discount, Total = total, ot.Status, CreatedAt = createdAt, PaidAt = paidAt });

            foreach (var pc in pickedCourses)
            {
                var price = pc.Spec.Disc ?? pc.Spec.Price;
                await conn.ExecuteAsync(@"
                    INSERT INTO dbo.OrderDetails (OrderId, CourseId, CourseTitle, UnitPrice)
                    VALUES (@OrderId, @CourseId, @Title, @Price);",
                    new { OrderId = oid, CourseId = pc.Id, pc.Spec.Title, Price = price });
            }

            var payStatus = ot.Status == "Paid" ? "Success" : (ot.Status == "Cancelled" ? "Cancelled" : "Pending");
            var respCode = ot.Status == "Paid" ? "00" : (ot.Status == "Cancelled" ? "24" : null);
            await conn.ExecuteAsync(@"
                INSERT INTO dbo.Payments (OrderId, TxnRef, Gateway, BankCode, Amount, TransactionNo, ResponseCode, TransactionStatus, Status, CreatedAt, VerifiedAt)
                VALUES (@OrderId, @TxnRef, 'VNPaySimulator', @Bank, @Total, @TxnNo, @RespCode, @RespCode, @PayStatus, @CreatedAt, @VerifiedAt);",
                new
                {
                    OrderId = oid,
                    TxnRef = txnRef,
                    Bank = ot.Bank,
                    Total = total,
                    TxnNo = ot.Status == "Paid" ? $"VNP{140000 + orderSeq}" : null,
                    RespCode = respCode,
                    PayStatus = payStatus,
                    CreatedAt = createdAt,
                    VerifiedAt = payStatus == "Success" ? (DateTime?)createdAt : null
                });

            if (ot.Status == "Paid")
            {
                foreach (var pc in pickedCourses)
                {
                    var enrolled = await conn.ExecuteScalarAsync<int>(
                        "SELECT COUNT(*) FROM dbo.Enrollments WHERE UserId = @UserId AND CourseId = @CourseId",
                        new { UserId = uid, CourseId = pc.Id });
                    if (enrolled == 0)
                    {
                        await conn.ExecuteAsync(
                            "INSERT INTO dbo.Enrollments (UserId, CourseId, OrderId, EnrolledAt) VALUES (@UserId, @CourseId, @OrderId, @EnrolledAt);",
                            new { UserId = uid, CourseId = pc.Id, OrderId = oid, EnrolledAt = createdAt });
                    }

                    var lids = courseLessonMap[pc.Id];
                    for (int k = 0; k < Math.Min(2, lids.Count); k++)
                    {
                        var prog = await conn.ExecuteScalarAsync<int>(
                            "SELECT COUNT(*) FROM dbo.LearningProgress WHERE UserId = @UserId AND LessonId = @LessonId",
                            new { UserId = uid, LessonId = lids[k] });
                        if (prog == 0)
                        {
                            await conn.ExecuteAsync(
                                "INSERT INTO dbo.LearningProgress (UserId, CourseId, LessonId, IsCompleted) VALUES (@UserId, @CourseId, @LessonId, @True);",
                                new { UserId = uid, CourseId = pc.Id, LessonId = lids[k], True = true });
                        }
                    }
                }
            }
            orderSeq++;
        }

        var freeCourseId = courseIds[11];
        var freeOwned = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(*) FROM dbo.Enrollments WHERE UserId = @UserId AND CourseId = @CourseId",
            new { UserId = studentIds[0], CourseId = freeCourseId });
        if (freeOwned == 0)
        {
            await conn.ExecuteAsync(
                "INSERT INTO dbo.Enrollments (UserId, CourseId, OrderId) VALUES (@UserId, @CourseId, NULL);",
                new { UserId = studentIds[0], CourseId = freeCourseId });
        }

        var forumPosts = new[]
        {
            (CourseIdx: (int?)0, UserId: studentIds[0], Title: "Kinh nghiệm tích hợp cổng thanh toán VNPay Sandbox không bị lỗi Sai chữ ký (Code 97)",
             Content: "Chào mọi người, khi mình tích hợp VNPay Sandbox v2.1.0 ở bài thực hành, lúc đầu hay gặp lỗi checksum 97. Bí quyết là phải sắp xếp các tham số theo thứ tự bảng chữ cái Ordinal, loại bỏ giá trị rỗng và dùng HMAC-SHA512 trên chuỗi URL encoded chuẩn.", Views: 148, Pinned: true),
            (CourseIdx: (int?)6, UserId: studentIds[4], Title: "Chia sẻ tài liệu ôn tập REST API & JWT Authentication cho đồ án cuối kỳ",
             Content: "Mình tổng hợp checklist kiểm tra bảo mật API: lưu mật khẩu bằng PBKDF2/BCrypt, không tin tưởng giá tiền gửi từ client mà tính lại từ Database, và phân quyền chặt chẽ theo Role Admin/Instructor/Student.", Views: 96, Pinned: false),
            (CourseIdx: (int?)12, UserId: studentIds[2], Title: "Cách thiết kế Star Schema trong Power BI cho dữ liệu đơn hàng nhiều chi tiết",
             Content: "Các bạn cho mình hỏi khi kết nối bảng Orders và OrderDetails vào Power BI thì nên đặt bảng Fact là OrderDetails hay gộp thành 1 bảng để tính DAX mượt nhất ạ?", Views: 73, Pinned: false),
            (CourseIdx: (int?)null, UserId: instructorUserIds[0], Title: "[Thông báo] Hướng dẫn chuẩn bị bảo vệ đồ án Thương mại điện tử học kỳ này",
             Content: "Các bạn sinh viên lưu ý chuẩn bị kịch bản demo tập trung vào luồng nghiệp vụ thực tế: Giỏ hàng -> Kiểm tra đơn hàng -> Thanh toán liên ngân hàng có xác minh chữ ký -> Mở khóa học tập và Tương tác cộng đồng.", Views: 235, Pinned: true),
            (CourseIdx: (int?)3, UserId: studentIds[6], Title: "Thảo luận về chỉ số ROAS và tỷ lệ chuyển đổi khi chạy quảng cáo TikTok Shop",
             Content: "Mình đang thử nghiệm chiến dịch cho sản phẩm gia dụng, lượt xem video cao nhưng tỷ lệ click vào giỏ hàng còn thấp. Mọi người góp ý giúp mình tối ưu 3 giây đầu nhé.", Views: 64, Pinned: false)
        };

        foreach (var fp in forumPosts)
        {
            var pid = await db.InsertIdAsync(
                conn,
                "INSERT INTO dbo.ForumPosts (CourseId, UserId, Title, Content, ViewCount, IsPinned)",
                "VALUES (@CourseId, @UserId, @Title, @Content, @Views, @Pinned)",
                new { CourseId = fp.CourseIdx.HasValue ? (int?)courseIds[fp.CourseIdx.Value] : null, fp.UserId, fp.Title, fp.Content, fp.Views, fp.Pinned });

            var c1Id = await db.InsertIdAsync(
                conn,
                "INSERT INTO dbo.ForumComments (PostId, UserId, Content)",
                "VALUES (@PostId, @UserId, @Content)",
                new { PostId = pid, UserId = instructorUserIds[0], Content = "Bài chia sẻ rất hữu ích! Ngoài ra nhớ kiểm tra thêm số tiền vnp_Amount phải nhân 100 và tránh xử lý trùng khi IPN gọi lại nhiều lần nhé." });

            await conn.ExecuteAsync(@"
                INSERT INTO dbo.ForumComments (PostId, UserId, ParentCommentId, Content)
                VALUES (@PostId, @UserId, @ParentId, @Content);",
                new { PostId = pid, UserId = fp.UserId, ParentId = c1Id, Content = "Dạ em cảm ơn thầy đã nhắc nhở ạ, em đã bổ sung kiểm tra idempotency ở backend rồi ạ!" });
        }

        var qaList = new[]
        {
            (CourseIdx: 0, UserId: studentIds[0], Title: "Tại sao hệ thống cần xác minh cả ReturnUrl và IPN khi thanh toán VNPay?",
             Content: "Em thấy khi thanh toán xong trình duyệt đã chuyển hướng về ReturnUrl rồi, vậy vai trò của IPN là gì và xử lý thế nào để không cấp quyền học 2 lần?",
             Resolved: true, InstUser: instructorUserIds[0],
             Reply: "ReturnUrl chỉ phục vụ hiển thị giao diện cho người dùng (có thể bị đóng trình duyệt giữa chừng). IPN là kênh Server-to-Server đáng tin cậy để cập nhật trạng thái đơn hàng. Backend phải kiểm tra trạng thái đơn trước khi cập nhật để chống xử lý trùng (idempotency)."),
            (CourseIdx: 6, UserId: studentIds[4], Title: "Làm sao ngăn học viên chưa mua khóa học truy cập trực tiếp URL bài giảng?",
             Content: "Nếu một người biết ID bài học và gõ thẳng lên thanh địa chỉ thì API xử lý như thế nào để bảo vệ nội dung trả phí ạ?",
             Resolved: true, InstUser: instructorUserIds[2],
             Reply: "Mọi API trả nội dung bài học phải đi qua xác thực JWT và truy vấn bảng Enrollments trong Database để kiểm tra (UserId, CourseId) đã tồn tại chưa. Nếu chưa mua sẽ trả về HTTP 403 Forbidden."),
            (CourseIdx: 12, UserId: studentIds[2], Title: "Hàm CALCULATE kết hợp ALLSELECTED dùng trong trường hợp nào?",
             Content: "Em muốn tính tỷ trọng doanh thu từng danh mục so với tổng doanh thu đang được lọc trên slicer thì viết công thức DAX ra sao ạ?",
             Resolved: false, InstUser: 0, Reply: "")
        };

        foreach (var q in qaList)
        {
            var qid = await db.InsertIdAsync(
                conn,
                "INSERT INTO dbo.Questions (CourseId, UserId, Title, Content, IsResolved)",
                "VALUES (@CourseId, @UserId, @Title, @Content, @Resolved)",
                new { CourseId = courseIds[q.CourseIdx], q.UserId, q.Title, q.Content, q.Resolved });

            if (q.InstUser > 0)
            {
                await conn.ExecuteAsync(@"
                    INSERT INTO dbo.Answers (QuestionId, UserId, Content, IsHelpful)
                    VALUES (@QuestionId, @UserId, @Content, @True);",
                    new { QuestionId = qid, UserId = q.InstUser, Content = q.Reply, True = true });
            }
        }

        var reviewsData = new[]
        {
            (CourseIdx: 0, UserId: studentIds[9], Rating: 5, Comment: "Khóa học cực kỳ thực tế, phần tích hợp thanh toán VNPay và bảo mật đơn hàng giúp mình hiểu rõ toàn bộ luồng nghiệp vụ TMĐT."),
            (CourseIdx: 0, UserId: studentIds[3], Rating: 5, Comment: "Giảng viên giải thích rất dễ hiểu, bám sát thực tế triển khai tại Việt Nam."),
            (CourseIdx: 0, UserId: studentIds[7], Rating: 4, Comment: "Nội dung đầy đủ, có bài tập case study hay. Rất đáng học cho sinh viên năm cuối."),
            (CourseIdx: 6, UserId: studentIds[9], Rating: 5, Comment: "Từ người mới làm quen ASP.NET Core và React mà mình đã tự code được hệ thống hoàn chỉnh."),
            (CourseIdx: 6, UserId: studentIds[4], Rating: 5, Comment: "Kiến trúc tách bạch Frontend - Backend - SQL Server rất sạch và dễ bảo trì."),
            (CourseIdx: 3, UserId: studentIds[2], Rating: 5, Comment: "Lộ trình Digital Marketing bài bản, ví dụ số liệu thực tế dễ áp dụng."),
            (CourseIdx: 12, UserId: studentIds[4], Rating: 5, Comment: "Phần hướng dẫn thiết kế Dashboard điều hành giúp mình làm báo cáo thực tập rất ấn tượng."),
            (CourseIdx: 1, UserId: studentIds[1], Rating: 5, Comment: "Kiến thức về HMAC-SHA512, chống giả mạo số tiền và đối soát giao dịch rất giá trị.")
        };

        foreach (var r in reviewsData)
        {
            await conn.ExecuteAsync(@"
                INSERT INTO dbo.Reviews (CourseId, UserId, Rating, Comment)
                VALUES (@CourseId, @UserId, @Rating, @Comment);",
                new { CourseId = courseIds[r.CourseIdx], r.UserId, r.Rating, r.Comment });
        }

        await conn.ExecuteAsync(@"
            INSERT INTO dbo.Notifications (UserId, Title, Message, Link) VALUES
            (@Stud1, @T1, @M1, '/courses/xay-dung-van-hanh-tmdt-toan-dien?tab=qa'),
            (@Stud1, @T2, @M2, '/my-courses'),
            (@AdminId, @T3, @M3, '/admin');",
            new
            {
                Stud1 = studentIds[0],
                AdminId = adminId,
                T1 = "Câu hỏi của bạn đã được trả lời",
                M1 = "TS. Trần Minh Hoàng đã trả lời câu hỏi về ReturnUrl và IPN trong khóa học TMĐT.",
                T2 = "Thanh toán thành công",
                M2 = "Đơn hàng khóa học của bạn đã được xác nhận. Chúc bạn học tập hiệu quả!",
                T3 = "Hệ thống đã sẵn sàng",
                M3 = "Dữ liệu mẫu Learnova đã được khởi tạo đầy đủ."
            });

        logger.LogInformation("Database seed completed successfully.");
    }

    private static async Task EnsurePostgresSchemaAsync(System.Data.IDbConnection conn)
    {
        const string pgSchema = @"
CREATE SCHEMA IF NOT EXISTS dbo;

CREATE TABLE IF NOT EXISTS dbo.Roles (
    Id SERIAL PRIMARY KEY,
    Name VARCHAR(50) NOT NULL UNIQUE,
    DisplayName VARCHAR(100) NOT NULL,
    Description VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS dbo.Users (
    Id SERIAL PRIMARY KEY,
    RoleId INT NOT NULL REFERENCES dbo.Roles(Id),
    FullName VARCHAR(150) NOT NULL,
    Email VARCHAR(150) NOT NULL UNIQUE,
    PasswordHash VARCHAR(500) NOT NULL,
    Phone VARCHAR(30),
    AvatarUrl VARCHAR(500),
    Bio VARCHAR(1000),
    IsActive BOOLEAN NOT NULL DEFAULT TRUE,
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UpdatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dbo.PasswordResetTokens (
    Id SERIAL PRIMARY KEY,
    UserId INT NOT NULL REFERENCES dbo.Users(Id) ON DELETE CASCADE,
    Token VARCHAR(128) NOT NULL UNIQUE,
    ExpiresAt TIMESTAMPTZ NOT NULL,
    UsedAt TIMESTAMPTZ,
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dbo.Instructors (
    Id SERIAL PRIMARY KEY,
    UserId INT NOT NULL UNIQUE REFERENCES dbo.Users(Id) ON DELETE CASCADE,
    Headline VARCHAR(200) NOT NULL,
    Expertise VARCHAR(255) NOT NULL,
    ExperienceYears INT NOT NULL DEFAULT 1,
    Bio VARCHAR(2000),
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dbo.Categories (
    Id SERIAL PRIMARY KEY,
    Name VARCHAR(120) NOT NULL,
    Slug VARCHAR(120) NOT NULL UNIQUE,
    Icon VARCHAR(50) NOT NULL DEFAULT 'BookOpen',
    Description VARCHAR(500),
    DisplayOrder INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS dbo.Courses (
    Id SERIAL PRIMARY KEY,
    CategoryId INT NOT NULL REFERENCES dbo.Categories(Id),
    InstructorId INT NOT NULL REFERENCES dbo.Instructors(Id),
    Title VARCHAR(250) NOT NULL,
    Slug VARCHAR(250) NOT NULL UNIQUE,
    ShortDescription VARCHAR(500) NOT NULL,
    Description TEXT NOT NULL,
    ThumbnailUrl VARCHAR(500) NOT NULL,
    PreviewVideoUrl VARCHAR(500),
    Price NUMERIC(18,0) NOT NULL CHECK (Price >= 0),
    DiscountPrice NUMERIC(18,0) CHECK (DiscountPrice IS NULL OR DiscountPrice >= 0),
    Level VARCHAR(50) NOT NULL,
    Language VARCHAR(50) NOT NULL DEFAULT 'Tiếng Việt',
    TotalDurationMinutes INT NOT NULL DEFAULT 0,
    IsFeatured BOOLEAN NOT NULL DEFAULT FALSE,
    IsBestseller BOOLEAN NOT NULL DEFAULT FALSE,
    Status VARCHAR(30) NOT NULL DEFAULT 'Published',
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UpdatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dbo.CourseSections (
    Id SERIAL PRIMARY KEY,
    CourseId INT NOT NULL REFERENCES dbo.Courses(Id) ON DELETE CASCADE,
    Title VARCHAR(250) NOT NULL,
    SortOrder INT NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS dbo.Lessons (
    Id SERIAL PRIMARY KEY,
    SectionId INT NOT NULL REFERENCES dbo.CourseSections(Id) ON DELETE CASCADE,
    Title VARCHAR(250) NOT NULL,
    ContentType VARCHAR(20) NOT NULL DEFAULT 'video',
    VideoUrl VARCHAR(500),
    ArticleContent TEXT,
    DurationMinutes INT NOT NULL DEFAULT 10,
    IsPreview BOOLEAN NOT NULL DEFAULT FALSE,
    SortOrder INT NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS dbo.Cart (
    Id SERIAL PRIMARY KEY,
    UserId INT NOT NULL UNIQUE REFERENCES dbo.Users(Id) ON DELETE CASCADE,
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dbo.CartItems (
    Id SERIAL PRIMARY KEY,
    CartId INT NOT NULL REFERENCES dbo.Cart(Id) ON DELETE CASCADE,
    CourseId INT NOT NULL REFERENCES dbo.Courses(Id) ON DELETE CASCADE,
    AddedAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (CartId, CourseId)
);

CREATE TABLE IF NOT EXISTS dbo.Coupons (
    Id SERIAL PRIMARY KEY,
    Code VARCHAR(50) NOT NULL UNIQUE,
    Description VARCHAR(255),
    DiscountType VARCHAR(20) NOT NULL,
    DiscountValue NUMERIC(18,0) NOT NULL CHECK (DiscountValue > 0),
    MinOrderAmount NUMERIC(18,0) NOT NULL DEFAULT 0,
    MaxDiscountAmount NUMERIC(18,0),
    UsageLimit INT NOT NULL DEFAULT 100,
    UsedCount INT NOT NULL DEFAULT 0,
    ExpiresAt TIMESTAMPTZ NOT NULL,
    IsActive BOOLEAN NOT NULL DEFAULT TRUE,
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dbo.Orders (
    Id SERIAL PRIMARY KEY,
    OrderCode VARCHAR(50) NOT NULL UNIQUE,
    UserId INT NOT NULL REFERENCES dbo.Users(Id),
    CouponId INT REFERENCES dbo.Coupons(Id),
    SubTotal NUMERIC(18,0) NOT NULL,
    DiscountAmount NUMERIC(18,0) NOT NULL DEFAULT 0,
    TotalAmount NUMERIC(18,0) NOT NULL,
    Status VARCHAR(30) NOT NULL DEFAULT 'Pending',
    PaymentMethod VARCHAR(50) NOT NULL DEFAULT 'VNPay',
    Note VARCHAR(500),
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PaidAt TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS dbo.OrderDetails (
    Id SERIAL PRIMARY KEY,
    OrderId INT NOT NULL REFERENCES dbo.Orders(Id) ON DELETE CASCADE,
    CourseId INT NOT NULL REFERENCES dbo.Courses(Id),
    CourseTitle VARCHAR(250) NOT NULL,
    UnitPrice NUMERIC(18,0) NOT NULL
);

CREATE TABLE IF NOT EXISTS dbo.Payments (
    Id SERIAL PRIMARY KEY,
    OrderId INT NOT NULL REFERENCES dbo.Orders(Id) ON DELETE CASCADE,
    TxnRef VARCHAR(64) NOT NULL UNIQUE,
    Gateway VARCHAR(40) NOT NULL,
    BankCode VARCHAR(30),
    Amount NUMERIC(18,0) NOT NULL,
    TransactionNo VARCHAR(64),
    ResponseCode VARCHAR(20),
    TransactionStatus VARCHAR(20),
    SecureHash VARCHAR(256),
    RawPayload TEXT,
    Status VARCHAR(30) NOT NULL DEFAULT 'Pending',
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    VerifiedAt TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS dbo.Enrollments (
    Id SERIAL PRIMARY KEY,
    UserId INT NOT NULL REFERENCES dbo.Users(Id),
    CourseId INT NOT NULL REFERENCES dbo.Courses(Id),
    OrderId INT REFERENCES dbo.Orders(Id),
    EnrolledAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (UserId, CourseId)
);

CREATE TABLE IF NOT EXISTS dbo.LearningProgress (
    Id SERIAL PRIMARY KEY,
    UserId INT NOT NULL REFERENCES dbo.Users(Id) ON DELETE CASCADE,
    CourseId INT NOT NULL REFERENCES dbo.Courses(Id) ON DELETE CASCADE,
    LessonId INT NOT NULL REFERENCES dbo.Lessons(Id) ON DELETE CASCADE,
    IsCompleted BOOLEAN NOT NULL DEFAULT TRUE,
    CompletedAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (UserId, LessonId)
);

CREATE TABLE IF NOT EXISTS dbo.ForumPosts (
    Id SERIAL PRIMARY KEY,
    CourseId INT REFERENCES dbo.Courses(Id) ON DELETE SET NULL,
    UserId INT NOT NULL REFERENCES dbo.Users(Id),
    Title VARCHAR(250) NOT NULL,
    Content TEXT NOT NULL,
    ViewCount INT NOT NULL DEFAULT 0,
    IsPinned BOOLEAN NOT NULL DEFAULT FALSE,
    IsHidden BOOLEAN NOT NULL DEFAULT FALSE,
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UpdatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dbo.ForumComments (
    Id SERIAL PRIMARY KEY,
    PostId INT NOT NULL REFERENCES dbo.ForumPosts(Id) ON DELETE CASCADE,
    UserId INT NOT NULL REFERENCES dbo.Users(Id),
    ParentCommentId INT REFERENCES dbo.ForumComments(Id),
    Content TEXT NOT NULL,
    IsHidden BOOLEAN NOT NULL DEFAULT FALSE,
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dbo.Questions (
    Id SERIAL PRIMARY KEY,
    CourseId INT NOT NULL REFERENCES dbo.Courses(Id) ON DELETE CASCADE,
    LessonId INT REFERENCES dbo.Lessons(Id),
    UserId INT NOT NULL REFERENCES dbo.Users(Id),
    Title VARCHAR(250) NOT NULL,
    Content TEXT NOT NULL,
    IsResolved BOOLEAN NOT NULL DEFAULT FALSE,
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dbo.Answers (
    Id SERIAL PRIMARY KEY,
    QuestionId INT NOT NULL REFERENCES dbo.Questions(Id) ON DELETE CASCADE,
    UserId INT NOT NULL REFERENCES dbo.Users(Id),
    Content TEXT NOT NULL,
    IsHelpful BOOLEAN NOT NULL DEFAULT FALSE,
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dbo.Reviews (
    Id SERIAL PRIMARY KEY,
    CourseId INT NOT NULL REFERENCES dbo.Courses(Id) ON DELETE CASCADE,
    UserId INT NOT NULL REFERENCES dbo.Users(Id),
    Rating INT NOT NULL CHECK (Rating BETWEEN 1 AND 5),
    Comment VARCHAR(2000) NOT NULL,
    IsHidden BOOLEAN NOT NULL DEFAULT FALSE,
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UpdatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (UserId, CourseId)
);

CREATE TABLE IF NOT EXISTS dbo.Notifications (
    Id SERIAL PRIMARY KEY,
    UserId INT NOT NULL REFERENCES dbo.Users(Id) ON DELETE CASCADE,
    Title VARCHAR(200) NOT NULL,
    Message VARCHAR(500) NOT NULL,
    Link VARCHAR(300),
    IsRead BOOLEAN NOT NULL DEFAULT FALSE,
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW()
);";
        await conn.ExecuteAsync(pgSchema);
    }
}
