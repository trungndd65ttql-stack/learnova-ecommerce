using System.Security.Claims;
using System.Text;
using System.Text.RegularExpressions;

namespace NtuLearningHub.Api.Services;

public static class ControllerExtensions
{
    public static int? GetUserId(this ClaimsPrincipal user)
    {
        var raw = user.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(raw, out var id) ? id : null;
    }

    public static string? GetUserRole(this ClaimsPrincipal user)
        => user.FindFirstValue(ClaimTypes.Role);

    public static int? GetInstructorId(this ClaimsPrincipal user)
    {
        var raw = user.FindFirstValue("instructorId");
        return int.TryParse(raw, out var id) ? id : null;
    }

    public static string Slugify(string text)
    {
        var normalized = text.Trim().ToLowerInvariant()
            .Replace('đ', 'd')
            .Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder();
        foreach (var ch in normalized)
        {
            if (System.Globalization.CharUnicodeInfo.GetUnicodeCategory(ch) != System.Globalization.UnicodeCategory.NonSpacingMark)
                sb.Append(ch);
        }
        var clean = Regex.Replace(sb.ToString(), @"[^a-z0-9]+", "-").Trim('-');
        return string.IsNullOrEmpty(clean) ? $"item-{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}" : clean;
    }
}
