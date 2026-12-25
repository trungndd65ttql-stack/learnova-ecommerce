using System.Text.Json;
using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NtuLearningHub.Api.Models;
using NtuLearningHub.Api.Services;

namespace NtuLearningHub.Api.Controllers;

[ApiController]
[Route("api/payments")]
public class PaymentsController(DbService db, VnPayService vnPay, IConfiguration config) : ControllerBase
{
    private sealed class OrderPayRow
    {
        public int Id { get; set; }
        public string OrderCode { get; set; } = "";
        public string Status { get; set; } = "";
        public decimal TotalAmount { get; set; }
    }

    private sealed class PaymentSimRow
    {
        public int Id { get; set; }
        public string Gateway { get; set; } = "";
        public decimal Amount { get; set; }
        public string OrderCode { get; set; } = "";
    }

    private sealed class PaymentCallbackRow
    {
        public int Id { get; set; }
        public int OrderId { get; set; }
        public string Gateway { get; set; } = "";
        public decimal Amount { get; set; }
        public string Status { get; set; } = "";
        public int UserId { get; set; }
        public string OrderCode { get; set; } = "";
        public int? CouponId { get; set; }
        public string OrderStatus { get; set; } = "";
        public decimal TotalAmount { get; set; }
    }

    [HttpGet("status")]
    public IActionResult GetGatewayStatus()
    {
        return Ok(new
        {
            isRealSandboxConfigured = vnPay.IsRealSandboxConfigured,
            gatewayMode = vnPay.IsRealSandboxConfigured ? "VNPay" : "VNPaySimulator",
            sandboxPortal = "https://sandbox.vnpayment.vn/devreg"
        });
    }

    [Authorize]
    [HttpPost("create-vnpay")]
    public async Task<IActionResult> CreateVnPayPayment([FromBody] CreateVnPayRequest req)
    {
        var userId = User.GetUserId()!.Value;
        using var conn = db.CreateConnection();
        var order = await conn.QueryFirstOrDefaultAsync<OrderPayRow>(
            "SELECT Id, OrderCode, Status, TotalAmount FROM dbo.Orders WHERE Id = @Id AND UserId = @UserId",
            new { Id = req.OrderId, UserId = userId });

        if (order is null) return NotFound(new { message = "Không tìm thấy đơn hàng." });
        if (order.Status == "Paid")
            return BadRequest(new { message = "Đơn hàng này đã được thanh toán thành công trước đó." });
        if (order.TotalAmount <= 0)
            return BadRequest(new { message = "Đơn hàng 0đ không cần thanh toán qua cổng ngân hàng." });

        var txnRef = $"NTU{DateTime.UtcNow:yyyyMMddHHmmss}{Random.Shared.Next(1000, 9999)}";
        var ipAddr = ResolveClientIp(HttpContext);
        var frontendBase = Environment.GetEnvironmentVariable("FRONTEND_URL")
                           ?? config["FrontendUrl"]
                           ?? "http://localhost:5173";

        var (paymentUrl, secureHash, gatewayMode) = vnPay.CreatePaymentUrl(
            txnRef,
            order.TotalAmount,
            $"Thanh toan don hang {order.OrderCode} tai Learnova",
            ipAddr,
            req.BankCode,
            frontendBase);

        await conn.ExecuteAsync(@"
            INSERT INTO dbo.Payments (OrderId, TxnRef, Gateway, BankCode, Amount, SecureHash, Status)
            VALUES (@OrderId, @TxnRef, @Gateway, @BankCode, @Amount, @SecureHash, 'Pending');",
            new
            {
                OrderId = order.Id,
                TxnRef = txnRef,
                Gateway = gatewayMode,
                BankCode = req.BankCode?.Trim(),
                Amount = order.TotalAmount,
                SecureHash = secureHash
            });

        return Ok(new { paymentUrl, txnRef, gatewayMode, isSimulated = gatewayMode == "VNPaySimulator" });
    }

    [HttpGet("vnpay-return")]
    public async Task<IActionResult> VnPayReturn()
    {
        var queryDict = Request.Query.ToDictionary(k => k.Key, v => v.Value.ToString());
        var result = await ProcessVnPayCallbackAsync(queryDict);
        return Ok(result);
    }

    [HttpGet("vnpay-ipn")]
    public async Task<IActionResult> VnPayIpn()
    {
        var queryDict = Request.Query.ToDictionary(k => k.Key, v => v.Value.ToString());
        var result = await ProcessVnPayCallbackAsync(queryDict);
        return Ok(new { RspCode = result.IpnRspCode, Message = result.IpnMessage });
    }

    [Authorize]
    [HttpPost("simulator-confirm")]
    public async Task<IActionResult> SimulatorConfirm([FromBody] SimulatorConfirmRequest req)
    {
        var userId = User.GetUserId()!.Value;
        using var conn = db.CreateConnection();
        var payment = await conn.QueryFirstOrDefaultAsync<PaymentSimRow>(@"
            SELECT p.Id, p.Gateway, p.Amount, o.OrderCode
            FROM dbo.Payments p
            JOIN dbo.Orders o ON p.OrderId = o.Id
            WHERE p.TxnRef = @TxnRef AND o.UserId = @UserId;",
            new { req.TxnRef, UserId = userId });

        if (payment is null)
            return NotFound(new { message = "Không tìm thấy giao dịch cần mô phỏng." });
        if (payment.Gateway != "VNPaySimulator")
            return BadRequest(new { message = "Giao dịch này thuộc cổng VNPay thật, không dùng trình mô phỏng nội bộ." });

        var vnNow = DateTime.UtcNow.AddHours(7);
        var parameters = new Dictionary<string, string>
        {
            ["vnp_TmnCode"] = "NTU_SIM_DEMO",
            ["vnp_Amount"] = ((long)(payment.Amount * 100)).ToString(),
            ["vnp_BankCode"] = string.IsNullOrWhiteSpace(req.BankCode) ? "NCB" : req.BankCode.Trim(),
            ["vnp_BankTranNo"] = $"SIM{vnNow:yyyyMMddHHmmss}",
            ["vnp_CardType"] = "ATM",
            ["vnp_OrderInfo"] = $"Thanh toan don hang {payment.OrderCode} tai Learnova",
            ["vnp_PayDate"] = vnNow.ToString("yyyyMMddHHmmss"),
            ["vnp_ResponseCode"] = req.ResponseCode,
            ["vnp_TransactionNo"] = req.ResponseCode == "00" ? $"14{Random.Shared.Next(100000, 999999)}" : "0",
            ["vnp_TransactionStatus"] = req.ResponseCode,
            ["vnp_TxnRef"] = req.TxnRef
        };

        var hash = vnPay.SignParams(parameters, isSimulator: true);
        if (req.TamperHash)
            hash = "tampered_" + hash[9..];

        parameters["vnp_SecureHash"] = hash;
        var qs = string.Join("&", parameters.Select(kv => $"{Uri.EscapeDataString(kv.Key)}={Uri.EscapeDataString(kv.Value)}"));
        return Ok(new { returnQuery = qs });
    }

    private async Task<PaymentVerificationResult> ProcessVnPayCallbackAsync(Dictionary<string, string> query)
    {
        if (!query.TryGetValue("vnp_TxnRef", out var txnRef) || string.IsNullOrWhiteSpace(txnRef))
            return new PaymentVerificationResult(false, "99", "99", "Thiếu mã giao dịch vnp_TxnRef.", null, 0, null);

        query.TryGetValue("vnp_SecureHash", out var providedHash);
        query.TryGetValue("vnp_ResponseCode", out var responseCode);
        query.TryGetValue("vnp_TransactionStatus", out var txnStatus);
        query.TryGetValue("vnp_TransactionNo", out var transactionNo);
        query.TryGetValue("vnp_BankCode", out var bankCode);
        query.TryGetValue("vnp_Amount", out var rawAmount);

        using var conn = db.CreateConnection();
        conn.Open();

        var payment = await conn.QueryFirstOrDefaultAsync<PaymentCallbackRow>(@"
            SELECT p.Id, p.OrderId, p.Gateway, p.Amount, p.Status,
                   o.UserId, o.OrderCode, o.CouponId, o.Status AS OrderStatus, o.TotalAmount
            FROM dbo.Payments p
            JOIN dbo.Orders o ON p.OrderId = o.Id
            WHERE p.TxnRef = @TxnRef;", new { TxnRef = txnRef });

        if (payment is null)
            return new PaymentVerificationResult(false, "01", "01", "Không tìm thấy đơn hàng/giao dịch.", txnRef, 0, null);

        bool isSimulator = payment.Gateway == "VNPaySimulator";
        if (!vnPay.VerifySignature(query, providedHash, isSimulator))
        {
            return new PaymentVerificationResult(false, "97", "97",
                "Chữ ký bảo mật HMAC-SHA512 không hợp lệ (Sai chữ ký / dữ liệu bị chỉnh sửa).",
                txnRef, payment.Amount, payment.OrderCode);
        }

        if (!long.TryParse(rawAmount, out var vnpAmountScaled) || vnpAmountScaled != (long)(payment.TotalAmount * 100))
        {
            return new PaymentVerificationResult(false, "04", "04",
                "Số tiền thanh toán không khớp với giá trị đơn hàng trên hệ thống.",
                txnRef, payment.Amount, payment.OrderCode);
        }

        if (payment.Status == "Success" || payment.OrderStatus == "Paid")
        {
            return new PaymentVerificationResult(true, "02", "00",
                "Giao dịch đã được xác nhận thành công trước đó (đã chống xử lý trùng).",
                txnRef, payment.Amount, payment.OrderCode, isSimulator, true);
        }

        var rawPayload = JsonSerializer.Serialize(query);
        if (responseCode == "00" && (string.IsNullOrEmpty(txnStatus) || txnStatus == "00"))
        {
            using var tx = conn.BeginTransaction();
            try
            {
                await conn.ExecuteAsync($@"
                    UPDATE dbo.Payments
                    SET Status = 'Success', ResponseCode = @ResponseCode, TransactionStatus = @TxnStatus,
                        TransactionNo = @TransactionNo, BankCode = COALESCE(@BankCode, BankCode),
                        RawPayload = @RawPayload, VerifiedAt = {db.UtcNow}
                    WHERE Id = @PaymentId AND Status <> 'Success';",
                    new { PaymentId = payment.Id, ResponseCode = responseCode, TxnStatus = txnStatus ?? "00", TransactionNo = transactionNo, BankCode = bankCode, RawPayload = rawPayload }, tx);

                await conn.ExecuteAsync($@"
                    UPDATE dbo.Orders SET Status = 'Paid', PaidAt = {db.UtcNow}
                    WHERE Id = @OrderId AND Status <> 'Paid';",
                    new { OrderId = payment.OrderId }, tx);

                if (payment.CouponId.HasValue)
                {
                    await conn.ExecuteAsync(
                        "UPDATE dbo.Coupons SET UsedCount = UsedCount + 1 WHERE Id = @CouponId;",
                        new { CouponId = payment.CouponId.Value }, tx);
                }

                var orderCourses = await conn.QueryAsync<int>(
                    "SELECT CourseId FROM dbo.OrderDetails WHERE OrderId = @OrderId;",
                    new { OrderId = payment.OrderId }, tx);

                foreach (var cid in orderCourses)
                {
                    var already = await conn.ExecuteScalarAsync<int>(
                        "SELECT COUNT(*) FROM dbo.Enrollments WHERE UserId = @UserId AND CourseId = @CourseId;",
                        new { UserId = payment.UserId, CourseId = cid }, tx);
                    if (already == 0)
                    {
                        await conn.ExecuteAsync(
                            "INSERT INTO dbo.Enrollments (UserId, CourseId, OrderId) VALUES (@UserId, @CourseId, @OrderId);",
                            new { UserId = payment.UserId, CourseId = cid, OrderId = payment.OrderId }, tx);
                    }
                }

                await conn.ExecuteAsync(@"
                    DELETE FROM dbo.CartItems
                    WHERE CartId IN (SELECT Id FROM dbo.Cart WHERE UserId = @UserId)
                      AND CourseId IN (SELECT CourseId FROM dbo.OrderDetails WHERE OrderId = @OrderId);",
                    new { UserId = payment.UserId, OrderId = payment.OrderId }, tx);

                await conn.ExecuteAsync(@"
                    INSERT INTO dbo.Notifications (UserId, Title, Message, Link)
                    VALUES (@UserId, @Title, @Msg, '/my-courses');",
                    new
                    {
                        UserId = payment.UserId,
                        Title = "Thanh toán thành công",
                        Msg = $"Đơn hàng {payment.OrderCode} đã thanh toán thành công ({payment.Amount:N0}đ). Khóa học đã được mở khóa!"
                    }, tx);

                tx.Commit();
            }
            catch
            {
                tx.Rollback();
                throw;
            }

            return new PaymentVerificationResult(true, "00", "00",
                isSimulator
                    ? "Thanh toán thành công (Chế độ Mô phỏng VNPay Sandbox). Quyền học khóa học đã được kích hoạt!"
                    : "Thanh toán qua VNPay Sandbox thành công. Quyền học khóa học đã được kích hoạt!",
                txnRef, payment.Amount, payment.OrderCode, isSimulator, false, bankCode, transactionNo);
        }

        var failedStatus = responseCode == "24" ? "Cancelled" : "Failed";
        var failedMsg = responseCode == "24"
            ? "Bạn đã hủy giao dịch thanh toán. Đơn hàng chưa được kích hoạt."
            : $"Thanh toán thất bại (Mã phản hồi VNPay: {responseCode ?? "99"}). Vui lòng thử lại.";

        await conn.ExecuteAsync($@"
            UPDATE dbo.Payments
            SET Status = @Status, ResponseCode = @ResponseCode, TransactionStatus = @TxnStatus,
                BankCode = COALESCE(@BankCode, BankCode), RawPayload = @RawPayload, VerifiedAt = {db.UtcNow}
            WHERE Id = @PaymentId AND Status = 'Pending';",
            new { PaymentId = payment.Id, Status = failedStatus, ResponseCode = responseCode ?? "99", TxnStatus = txnStatus ?? "02", BankCode = bankCode, RawPayload = rawPayload });

        await conn.ExecuteAsync(@"
            UPDATE dbo.Orders SET Status = @Status WHERE Id = @OrderId AND Status = 'Pending';",
            new { OrderId = payment.OrderId, Status = failedStatus });

        if (failedStatus == "Cancelled")
        {
            await conn.ExecuteAsync(@"
                DELETE FROM dbo.CartItems
                WHERE CartId IN (SELECT Id FROM dbo.Cart WHERE UserId = @UserId)
                  AND CourseId IN (SELECT CourseId FROM dbo.OrderDetails WHERE OrderId = @OrderId);",
                new { UserId = payment.UserId, OrderId = payment.OrderId });
        }

        return new PaymentVerificationResult(false, "00", responseCode ?? "99", failedMsg,
            txnRef, payment.Amount, payment.OrderCode, isSimulator, false, bankCode, transactionNo);
    }

    private static string ResolveClientIp(HttpContext ctx)
    {
        var forwarded = ctx.Request.Headers["X-Forwarded-For"].FirstOrDefault();
        var raw = !string.IsNullOrWhiteSpace(forwarded)
            ? forwarded.Split(',')[0].Trim()
            : ctx.Connection.RemoteIpAddress?.MapToIPv4().ToString();

        if (string.IsNullOrWhiteSpace(raw) || raw == "::1" || raw.Contains(':'))
            return "127.0.0.1";
        return raw;
    }

    public record PaymentVerificationResult(
        bool Success,
        string IpnRspCode,
        string ResponseCode,
        string Message,
        string? TxnRef,
        decimal Amount,
        string? OrderCode,
        bool IsSimulated = false,
        bool AlreadyProcessed = false,
        string? BankCode = null,
        string? TransactionNo = null
    )
    {
        public string IpnMessage => IpnRspCode == "00" ? "Confirm Success" : Message;
    }
}
