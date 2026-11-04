namespace LogeHub.Api.Auth;

/// <summary>Claim names in Supabase access tokens. Inbound claim mapping is off, so these are the raw JWT names.</summary>
public static class SupabaseClaims
{
    public const string Subject = "sub";
    public const string Email = "email";
}
