using System.Security.Cryptography;
using LogeHub.Api.Auth;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace LogeHub.Api.IntegrationTests;

/// <summary>Issues Supabase-shaped access tokens signed with a key that only the tests know.</summary>
public sealed class TestTokens : IDisposable
{
    public const string SupabaseUrl = "https://test-project.supabase.co";
    public const string Issuer = SupabaseUrl + "/auth/v1";

    private readonly RSA _rsa = RSA.Create(2048);
    private readonly RSA _otherRsa = RSA.Create(2048);

    public TestTokens()
    {
        SigningKey = new RsaSecurityKey(_rsa) { KeyId = "test-key" };
    }

    public SecurityKey SigningKey { get; }

    public string Create(Guid userId, string? email = "member@example.dk", DateTime? expires = null, bool signWithUnknownKey = false)
    {
        var key = signWithUnknownKey ? new RsaSecurityKey(_otherRsa) { KeyId = "unknown-key" } : SigningKey;
        var claims = new Dictionary<string, object>
        {
            [SupabaseClaims.Subject] = userId.ToString(),
            ["role"] = "authenticated",
        };
        if (email is not null)
        {
            claims[SupabaseClaims.Email] = email;
        }

        var expiresAt = expires ?? DateTime.UtcNow.AddHours(1);
        return new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = Issuer,
            Audience = SupabaseAuthentication.Audience,
            NotBefore = expiresAt.AddHours(-2),
            IssuedAt = expiresAt.AddHours(-2),
            Expires = expiresAt,
            Claims = claims,
            SigningCredentials = new SigningCredentials(key, SecurityAlgorithms.RsaSha256),
        });
    }

    public void Dispose()
    {
        _rsa.Dispose();
        _otherRsa.Dispose();
    }
}
