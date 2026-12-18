using System.Net.Http.Headers;
using System.Security.Claims;
using System.Security.Cryptography;
using LogeHub.Api.Shared.Auth;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace LogeHub.Api.Tests;

/// <summary>Creates access tokens shaped like Supabase's, signed with a test key.</summary>
public static class TestTokens
{
    public const string SupabaseUrl = "http://supabase.test";
    public const string Issuer = SupabaseUrl + "/auth/v1";

    public static readonly SecurityKey SigningKey = new RsaSecurityKey(RSA.Create(2048)) { KeyId = "test-key" };

    private static readonly SecurityKey OtherKey = new RsaSecurityKey(RSA.Create(2048)) { KeyId = "test-key" };

    public static string For(Guid userId, string? email = null) =>
        Create(userId, email ?? $"{userId:N}@example.test", SigningKey);

    /// <summary>A well-formed token signed with a key the API does not trust.</summary>
    public static string WithUntrustedKey(Guid userId) =>
        Create(userId, $"{userId:N}@example.test", OtherKey);

    public static HttpClient WithToken(this HttpClient client, string token)
    {
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    private static string Create(Guid userId, string email, SecurityKey key) =>
        new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = Issuer,
            Audience = SupabaseAuthentication.Audience,
            Subject = new ClaimsIdentity([new Claim("sub", userId.ToString()), new Claim("email", email)]),
            Expires = DateTime.UtcNow.AddMinutes(10),
            SigningCredentials = new SigningCredentials(key, SecurityAlgorithms.RsaSha256),
        });
}
