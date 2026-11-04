using LogeHub.Application.Abstractions;

namespace LogeHub.Api.Auth;

/// <summary>Reads the caller from the validated JWT on the current request.</summary>
public sealed class HttpContextCurrentUser(IHttpContextAccessor httpContextAccessor) : ICurrentUser
{
    public bool IsAuthenticated => httpContextAccessor.HttpContext?.User.Identity?.IsAuthenticated == true;

    public Guid Id =>
        Guid.TryParse(httpContextAccessor.HttpContext?.User.FindFirst(SupabaseClaims.Subject)?.Value, out var id)
            ? id
            : throw new InvalidOperationException("No authenticated user with a valid 'sub' claim on this request.");

    public string? Email => httpContextAccessor.HttpContext?.User.FindFirst(SupabaseClaims.Email)?.Value;
}
