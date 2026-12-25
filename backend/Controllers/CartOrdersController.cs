using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NtuLearningHub.Api.Models;
using NtuLearningHub.Api.Services;

namespace NtuLearningHub.Api.Controllers;

[ApiController]
[Authorize]
public class CartOrdersController(DbService db) : ControllerBase
{
    private sealed class CouponRow
    {
        public int Id { get; set; }
        public string Code { get; set; } = "";
        public string? Description { get; set; }
        public string DiscountType { get; set; } = "";
        public decimal DiscountValue { get; set; }
        public decimal MinOrderAmount { get; set; }
        public decimal? MaxDiscountAmount { get; set; }
        public int UsageLimit { get; set; }
        public int UsedCount { get; set; }
        public DateTime ExpiresAt { get; set; }
        public bool IsActive { get; set; }
    }

    private sealed class CartCourseRow
    {
        public int Id { get; set; }
        public string Title { get; set; } = "";
        public decimal UnitPrice { get; set; }
    }

    private sealed record CouponEval(bool Valid, string? Message, decimal DiscountAmount, int? CouponId);

    private async Task<int> EnsureCartIdAsync(System.Data.IDbConnection conn, int userId)
    {
        var cartId = await conn.ExecuteScalarAsync<int?>("SELECT Id FROM dbo.Cart WHERE UserId = @UserId", new { UserId = userId });
        if (cartId.HasValue) return cartId.Value;

        return await db.InsertIdAsync(conn, "INSERT INTO dbo.Cart (UserId)", "VALUES (@UserId)", new { UserId = userId });
    }

    private static CouponEval EvaluateCoupon(CouponRow? coupon, decimal subTotal)
    {
        if (coupon is null) return new CouponEval(false, "Mã giảm giá không tồn tại.", 0, null);
        if (!coupon.IsActive) return new CouponEval(false, "Mã giảm giá đang bị vô hiệu hóa.", 0, null);
        if (coupon.ExpiresAt < DateTime.UtcNow) return new CouponEval(false, "Mã giảm giá đã hết hạn sử dụng.", 0, null);
        if (coupon.UsedCount >= coupon.UsageLimit) return new CouponEval(false, "Mã giảm giá đã hết lượt sử dụng.", 0, null);
        if (subTotal < coupon.MinOrderAmount)
            return new CouponEval(false, $"Đơn hàng tối thiểu {coupon.MinOrderAmount:N0}đ mới được áp dụng mã này.", 0, null);

        decimal discount = coupon.DiscountType == "Percent"
            ? Math.Round(subTotal * coupon.DiscountValue / 100m, 0)
            : coupon.DiscountValue;

        if (coupon.MaxDiscountAmount.HasValue && discount > coupon.MaxDiscountAmount.Value)
            discount = coupon.MaxDiscountAmount.Value;

        discount = Math.Min(subTotal, Math.Max(0, discount));
        return new CouponEval(true, null, discount, coupon.Id);
    }

    private sealed class CartItemDto
    {
        public int cartItemId { get; set; }
        public int courseId { get; set; }
        public string title { get; set; } = "";
        public string slug { get; set; } = "";
        public string thumbnailUrl { get; set; } = "";
        public decimal price { get; set; }
        public decimal? discountPrice { get; set; }
        public decimal effectivePrice { get; set; }
        public string instructorName { get; set; } = "";
        public string level { get; set; } = "";
        public int totalDurationMinutes { get; set; }
    }

    [HttpGet("api/cart")]
    public async Task<IActionResult> GetCart()
    {
        var userId = User.GetUserId()!.Value;
        using var conn = db.CreateConnection();
        var items = (await conn.QueryAsync<CartItemDto>(@"
            SELECT ci.Id AS cartItemId, c.Id AS courseId, c.Title AS title, c.Slug AS slug,
                   c.ThumbnailUrl AS thumbnailUrl, c.Price AS price, c.DiscountPrice AS discountPrice,
                   COALESCE(c.DiscountPrice, c.Price) AS effectivePrice,
                   u.FullName AS instructorName, c.Level AS level, c.TotalDurationMinutes AS totalDurationMinutes
            FROM dbo.Cart ca
            JOIN dbo.CartItems ci ON ci.CartId = ca.Id
            JOIN dbo.Courses c ON ci.CourseId = c.Id
            JOIN dbo.Instructors i ON c.InstructorId = i.Id
            JOIN dbo.Users u ON i.UserId = u.Id
            WHERE ca.UserId = @UserId
            ORDER BY ci.AddedAt DESC;",
            new { UserId = userId })).ToList();

        decimal subTotal = items.Sum(x => x.effectivePrice);
        return Ok(new { items, subTotal, count = items.Count });
    }

    [HttpPost("api/cart/items")]
    public async Task<IActionResult> AddToCart([FromBody] AddToCartRequest req)
    {
        var userId = User.GetUserId()!.Value;
        using var conn = db.CreateConnection();

        var status = await conn.ExecuteScalarAsync<string?>(
            "SELECT Status FROM dbo.Courses WHERE Id = @Id", new { Id = req.CourseId });
        if (status is null || status != "Published")
            return NotFound(new { message = "Khóa học không tồn tại hoặc chưa mở bán." });

        var owned = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(*) FROM dbo.Enrollments WHERE UserId = @UserId AND CourseId = @CourseId",
            new { UserId = userId, CourseId = req.CourseId });
        if (owned > 0)
            return Conflict(new { message = "Bạn đã sở hữu khóa học này rồi, không thể mua trùng." });

        var cartId = await EnsureCartIdAsync(conn, userId);
        var inCart = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(*) FROM dbo.CartItems WHERE CartId = @CartId AND CourseId = @CourseId",
            new { CartId = cartId, CourseId = req.CourseId });
        if (inCart > 0)
            return Ok(new { message = "Khóa học đã có trong giỏ hàng." });

        await conn.ExecuteAsync(
            "INSERT INTO dbo.CartItems (CartId, CourseId) VALUES (@CartId, @CourseId);",
            new { CartId = cartId, CourseId = req.CourseId });

        return Ok(new { message = "Đã thêm khóa học vào giỏ hàng." });
    }

    [HttpDelete("api/cart/items/{courseId:int}")]
    public async Task<IActionResult> RemoveFromCart(int courseId)
    {
        var userId = User.GetUserId()!.Value;
        using var conn = db.CreateConnection();
        await conn.ExecuteAsync(@"
            DELETE FROM dbo.CartItems
            WHERE CartId IN (SELECT Id FROM dbo.Cart WHERE UserId = @UserId)
              AND CourseId = @CourseId;",
            new { UserId = userId, CourseId = courseId });
        return Ok(new { message = "Đã xóa khóa học khỏi giỏ hàng." });
    }

    [HttpPost("api/cart/apply-coupon")]
    public async Task<IActionResult> ApplyCoupon([FromBody] ApplyCouponRequest req)
    {
        var userId = User.GetUserId()!.Value;
        if (string.IsNullOrWhiteSpace(req.Code))
            return BadRequest(new { message = "Vui lòng nhập mã giảm giá." });

        using var conn = db.CreateConnection();
        decimal subTotal;
        if (req.CourseIds is { Length: > 0 })
        {
            var requestedIds = req.CourseIds.Distinct().ToArray();
            subTotal = await conn.ExecuteScalarAsync<decimal?>($@"
                SELECT SUM(COALESCE(c.DiscountPrice, c.Price))
                FROM dbo.Courses c
                WHERE c.Status = 'Published' AND {db.InArray("c.Id", "CourseIds")};",
                new { CourseIds = requestedIds }) ?? 0m;
        }
        else
        {
            subTotal = await conn.ExecuteScalarAsync<decimal?>(@"
                SELECT SUM(COALESCE(c.DiscountPrice, c.Price))
                FROM dbo.Cart ca
                JOIN dbo.CartItems ci ON ci.CartId = ca.Id
                JOIN dbo.Courses c ON ci.CourseId = c.Id
                WHERE ca.UserId = @UserId;", new { UserId = userId }) ?? 0m;
        }

        if (subTotal <= 0)
            return BadRequest(new { message = "Giỏ hàng trống hoặc chỉ có khóa học miễn phí." });

        var coupon = await conn.QueryFirstOrDefaultAsync<CouponRow>(
            "SELECT * FROM dbo.Coupons WHERE Code = @Code", new { Code = req.Code.Trim().ToUpperInvariant() });

        var eval = EvaluateCoupon(coupon, subTotal);
        if (!eval.Valid)
            return BadRequest(new { message = eval.Message });

        return Ok(new
        {
            code = coupon!.Code,
            description = coupon.Description,
            subTotal,
            discountAmount = eval.DiscountAmount,
            totalAmount = subTotal - eval.DiscountAmount
        });
    }

    [HttpPost("api/orders/checkout")]
    public async Task<IActionResult> Checkout([FromBody] CheckoutRequest req)
    {
        var userId = User.GetUserId()!.Value;
        using var conn = db.CreateConnection();
        conn.Open();

        List<CartCourseRow> cartCourses;
        bool isBuyNowSelection = req.CourseIds is { Length: > 0 };
        if (isBuyNowSelection)
        {
            var requestedIds = req.CourseIds!.Distinct().ToArray();
            cartCourses = (await conn.QueryAsync<CartCourseRow>($@"
                SELECT c.Id, c.Title, COALESCE(c.DiscountPrice, c.Price) AS UnitPrice
                FROM dbo.Courses c
                WHERE c.Status = 'Published' AND {db.InArray("c.Id", "CourseIds")};",
                new { CourseIds = requestedIds })).ToList();
        }
        else
        {
            cartCourses = (await conn.QueryAsync<CartCourseRow>(@"
                SELECT c.Id, c.Title, COALESCE(c.DiscountPrice, c.Price) AS UnitPrice
                FROM dbo.Cart ca
                JOIN dbo.CartItems ci ON ci.CartId = ca.Id
                JOIN dbo.Courses c ON ci.CourseId = c.Id
                WHERE ca.UserId = @UserId AND c.Status = 'Published';",
                new { UserId = userId })).ToList();
        }

        if (cartCourses.Count == 0)
            return BadRequest(new { message = isBuyNowSelection ? "Không tìm thấy khóa học hợp lệ để thanh toán." : "Giỏ hàng của bạn đang trống." });

        var courseIds = cartCourses.Select(x => x.Id).ToArray();
        var alreadyOwnedCount = await conn.ExecuteScalarAsync<int>(
            $"SELECT COUNT(*) FROM dbo.Enrollments WHERE UserId = @UserId AND {db.InArray("CourseId", "CourseIds")};",
            new { UserId = userId, CourseIds = courseIds });
        if (alreadyOwnedCount > 0)
            return Conflict(new { message = isBuyNowSelection ? "Bạn đã sở hữu khóa học này rồi, không thể mua trùng." : "Giỏ hàng chứa khóa học bạn đã sở hữu. Vui lòng xóa khỏi giỏ trước khi đặt mua." });

        decimal subTotal = cartCourses.Sum(x => x.UnitPrice);
        decimal discountAmount = 0;
        int? couponId = null;

        if (!string.IsNullOrWhiteSpace(req.CouponCode))
        {
            var coupon = await conn.QueryFirstOrDefaultAsync<CouponRow>(
                "SELECT * FROM dbo.Coupons WHERE Code = @Code", new { Code = req.CouponCode.Trim().ToUpperInvariant() });
            var eval = EvaluateCoupon(coupon, subTotal);
            if (!eval.Valid)
                return BadRequest(new { message = eval.Message });
            discountAmount = eval.DiscountAmount;
            couponId = eval.CouponId;
        }

        decimal totalAmount = Math.Max(0, subTotal - discountAmount);
        var orderCode = $"NTU{DateTime.UtcNow:yyyyMMddHHmmss}{Random.Shared.Next(100, 999)}";
        var initialStatus = totalAmount == 0 ? "Paid" : "Pending";
        DateTime? paidAt = totalAmount == 0 ? DateTime.UtcNow : null;

        using var tx = conn.BeginTransaction();
        try
        {
            var orderId = await db.InsertIdAsync(
                conn,
                "INSERT INTO dbo.Orders (OrderCode, UserId, CouponId, SubTotal, DiscountAmount, TotalAmount, Status, PaymentMethod, Note, PaidAt)",
                "VALUES (@OrderCode, @UserId, @CouponId, @SubTotal, @DiscountAmount, @TotalAmount, @Status, @PaymentMethod, @Note, @PaidAt)",
                new
                {
                    OrderCode = orderCode,
                    UserId = userId,
                    CouponId = couponId,
                    SubTotal = subTotal,
                    DiscountAmount = discountAmount,
                    TotalAmount = totalAmount,
                    Status = initialStatus,
                    PaymentMethod = totalAmount == 0 ? "Free" : "VNPay",
                    Note = req.Note?.Trim(),
                    PaidAt = paidAt
                },
                tx);

            foreach (var item in cartCourses)
            {
                await conn.ExecuteAsync(@"
                    INSERT INTO dbo.OrderDetails (OrderId, CourseId, CourseTitle, UnitPrice)
                    VALUES (@OrderId, @CourseId, @Title, @Price);",
                    new { OrderId = orderId, CourseId = item.Id, item.Title, Price = item.UnitPrice }, tx);
            }

            if (totalAmount == 0)
            {
                foreach (var item in cartCourses)
                {
                    await conn.ExecuteAsync(
                        "INSERT INTO dbo.Enrollments (UserId, CourseId, OrderId) VALUES (@UserId, @CourseId, @OrderId);",
                        new { UserId = userId, CourseId = item.Id, OrderId = orderId }, tx);
                }
                await conn.ExecuteAsync($@"
                    DELETE FROM dbo.CartItems
                    WHERE CartId IN (SELECT Id FROM dbo.Cart WHERE UserId = @UserId)
                      AND {db.InArray("CourseId", "CourseIds")};",
                    new { UserId = userId, CourseIds = courseIds }, tx);
            }

            tx.Commit();
            return Ok(new { orderId, orderCode, subTotal, discountAmount, totalAmount, status = initialStatus });
        }
        catch
        {
            tx.Rollback();
            throw;
        }
    }

    [HttpGet("api/orders/my")]
    public async Task<IActionResult> MyOrders()
    {
        var userId = User.GetUserId()!.Value;
        using var conn = db.CreateConnection();
        var orders = (await conn.QueryAsync<dynamic>(@"
            SELECT o.Id AS ""id"", o.OrderCode AS ""orderCode"", o.SubTotal AS ""subTotal"", o.DiscountAmount AS ""discountAmount"",
                   o.TotalAmount AS ""totalAmount"", o.Status AS ""status"", o.PaymentMethod AS ""paymentMethod"",
                   o.CreatedAt AS ""createdAt"", o.PaidAt AS ""paidAt""
            FROM dbo.Orders o
            WHERE o.UserId = @UserId
            ORDER BY o.CreatedAt DESC;",
            new { UserId = userId })).ToList();

        var orderIds = orders.Select(o => (int)o.id).ToArray();
        var payments = orderIds.Length == 0
            ? new List<dynamic>()
            : (await conn.QueryAsync<dynamic>($@"
                SELECT OrderId AS ""orderId"", TxnRef AS ""txnRef"", Gateway AS ""gateway"", BankCode AS ""bankCode"",
                       TransactionNo AS ""transactionNo"", ResponseCode AS ""responseCode"", CreatedAt AS ""createdAt""
                FROM dbo.Payments WHERE {db.InArray("OrderId", "OrderIds")} ORDER BY CreatedAt DESC;",
                new { OrderIds = orderIds })).ToList();

        var details = orderIds.Length == 0
            ? new List<dynamic>()
            : (await conn.QueryAsync<dynamic>($@"
                SELECT od.OrderId AS ""orderId"", od.CourseId AS ""courseId"", od.CourseTitle AS ""courseTitle"", od.UnitPrice AS ""unitPrice"",
                       c.Slug AS ""courseSlug"", c.ThumbnailUrl AS ""thumbnailUrl""
                FROM dbo.OrderDetails od
                JOIN dbo.Courses c ON od.CourseId = c.Id
                WHERE {db.InArray("od.OrderId", "OrderIds")};", new { OrderIds = orderIds })).ToList();

        var result = orders.Select(o =>
        {
            var latestPay = payments.FirstOrDefault(p => (int)p.orderId == (int)o.id);
            return new
            {
                id = (int)o.id,
                orderCode = (string)o.orderCode,
                subTotal = Convert.ToDecimal(o.subTotal),
                discountAmount = Convert.ToDecimal(o.discountAmount),
                totalAmount = Convert.ToDecimal(o.totalAmount),
                status = (string)o.status,
                paymentMethod = (string)o.paymentMethod,
                createdAt = (DateTime)o.createdAt,
                paidAt = (DateTime?)o.paidAt,
                txnRef = (string?)latestPay?.txnRef,
                gateway = (string?)latestPay?.gateway,
                bankCode = (string?)latestPay?.bankCode,
                transactionNo = (string?)latestPay?.transactionNo,
                responseCode = (string?)latestPay?.responseCode,
                items = details.Where(d => (int)d.orderId == (int)o.id).ToList()
            };
        });

        return Ok(result);
    }
}
