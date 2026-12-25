using System.Net;
using System.Security.Cryptography;
using System.Text;

namespace NtuLearningHub.Api.Services;

/// <summary>
/// Implements VNPay v2.1.0 HMAC-SHA512 payment URL signing and return/IPN signature verification,
/// plus an explicitly labeled local Sandbox Simulator fallback when merchant keys are not configured.
/// </summary>
public class VnPayService(IConfiguration config)
{
    public string TmnCode => (Environment.GetEnvironmentVariable("VNPAY_TMN_CODE")
                              ?? config["VnPay:TmnCode"] ?? "").Trim();

    public string HashSecret => (Environment.GetEnvironmentVariable("VNPAY_HASH_SECRET")
                                 ?? config["VnPay:HashSecret"] ?? "").Trim();

    public string SimulatorHashSecret => config["VnPay:SimulatorHashSecret"]
                                         ?? "NTU_VNPAY_SANDBOX_SIMULATOR_SECRET_65134009";

    public bool IsRealSandboxConfigured =>
        !string.IsNullOrWhiteSpace(TmnCode) && !string.IsNullOrWhiteSpace(HashSecret);

    public string PaymentGatewayUrl => (Environment.GetEnvironmentVariable("VNPAY_PAYMENT_URL")
                                        ?? config["VnPay:PaymentUrl"]
                                        ?? "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html").Trim();

    public string ReturnUrl => (Environment.GetEnvironmentVariable("VNPAY_RETURN_URL")
                                ?? config["VnPay:ReturnUrl"]
                                ?? "http://localhost:5173/payment/vnpay-return").Trim();

    public (string PaymentUrl, string SecureHash, string GatewayMode) CreatePaymentUrl(
        string txnRef,
        decimal amountVnd,
        string orderInfo,
        string ipAddr,
        string? bankCode,
        string frontendBaseUrl)
    {
        var vnNow = DateTime.UtcNow.AddHours(7);

        var useReal = IsRealSandboxConfigured;
        var tmnCode = useReal ? TmnCode : "NTU_SIM_DEMO";
        var secret = useReal ? HashSecret : SimulatorHashSecret;

        var vnpParams = new SortedDictionary<string, string>(StringComparer.Ordinal)
        {
            ["vnp_Version"] = "2.1.0",
            ["vnp_Command"] = "pay",
            ["vnp_TmnCode"] = tmnCode,
            ["vnp_Amount"] = ((long)(amountVnd * 100)).ToString(),
            ["vnp_CreateDate"] = vnNow.ToString("yyyyMMddHHmmss"),
            ["vnp_ExpireDate"] = vnNow.AddMinutes(15).ToString("yyyyMMddHHmmss"),
            ["vnp_CurrCode"] = "VND",
            ["vnp_IpAddr"] = string.IsNullOrWhiteSpace(ipAddr) ? "127.0.0.1" : ipAddr,
            ["vnp_Locale"] = "vn",
            ["vnp_OrderInfo"] = orderInfo,
            ["vnp_OrderType"] = "other",
            ["vnp_ReturnUrl"] = ReturnUrl,
            ["vnp_TxnRef"] = txnRef
        };

        if (!string.IsNullOrWhiteSpace(bankCode))
            vnpParams["vnp_BankCode"] = bankCode.Trim();

        var queryString = BuildQueryString(vnpParams);
        var secureHash = HmacSha512(secret, queryString);
        var baseUrl = useReal
            ? PaymentGatewayUrl
            : $"{frontendBaseUrl.TrimEnd('/')}/vnpay-simulator";

        var finalUrl = $"{baseUrl}?{queryString}&vnp_SecureHash={secureHash}";
        return (finalUrl, secureHash, useReal ? "VNPay" : "VNPaySimulator");
    }

    public string SignParams(IDictionary<string, string> parameters, bool isSimulator)
    {
        var sorted = new SortedDictionary<string, string>(StringComparer.Ordinal);
        foreach (var kv in parameters)
        {
            if (!string.IsNullOrEmpty(kv.Value) &&
                kv.Key != "vnp_SecureHash" &&
                kv.Key != "vnp_SecureHashType")
            {
                sorted[kv.Key] = kv.Value;
            }
        }
        var secret = isSimulator ? SimulatorHashSecret : HashSecret;
        return HmacSha512(secret, BuildQueryString(sorted));
    }

    public bool VerifySignature(IDictionary<string, string> parameters, string? providedHash, bool isSimulator)
    {
        if (string.IsNullOrWhiteSpace(providedHash)) return false;
        var secret = isSimulator ? SimulatorHashSecret : HashSecret;
        if (string.IsNullOrWhiteSpace(secret)) return false;

        var expected = SignParams(parameters, isSimulator);
        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(expected.ToLowerInvariant()),
            Encoding.UTF8.GetBytes(providedHash.ToLowerInvariant()));
    }

    private static string BuildQueryString(SortedDictionary<string, string> sorted)
    {
        var sb = new StringBuilder();
        foreach (var kv in sorted)
        {
            if (string.IsNullOrEmpty(kv.Value)) continue;
            if (sb.Length > 0) sb.Append('&');
            sb.Append(WebUtility.UrlEncode(kv.Key));
            sb.Append('=');
            sb.Append(WebUtility.UrlEncode(kv.Value));
        }
        return sb.ToString();
    }

    private static string HmacSha512(string key, string inputData)
    {
        var keyBytes = Encoding.UTF8.GetBytes(key);
        var inputBytes = Encoding.UTF8.GetBytes(inputData);
        using var hmac = new HMACSHA512(keyBytes);
        var hashBytes = hmac.ComputeHash(inputBytes);
        return Convert.ToHexString(hashBytes).ToLowerInvariant();
    }
}
