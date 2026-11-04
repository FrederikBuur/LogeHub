using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;

namespace LogeHub.Api.Auth;

public static class SupabaseAuthentication
{
    /// <summary>The audience Supabase puts in access tokens for signed-in users.</summary>
    public const string Audience = "authenticated";

    /// <summary>
    /// Validates Supabase access tokens: issuer, audience, signature (asymmetric keys from JWKS) and lifetime.
    /// Options are configured lazily so the app can start without configuration (build-time OpenAPI generation).
    /// </summary>
    public static IServiceCollection AddSupabaseAuthentication(this IServiceCollection services)
    {
        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer();

        services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IConfiguration>((options, configuration) =>
            {
                var supabaseUrl = configuration["Supabase:Url"]?.TrimEnd('/');
                if (string.IsNullOrEmpty(supabaseUrl))
                {
                    throw new InvalidOperationException("Configuration value 'Supabase:Url' is missing.");
                }

                var issuer = $"{supabaseUrl}/auth/v1";

                options.MapInboundClaims = false;
                options.ConfigurationManager = new ConfigurationManager<OpenIdConnectConfiguration>(
                    $"{issuer}/.well-known/jwks.json",
                    new JwksConfigurationRetriever(issuer),
                    new HttpDocumentRetriever { RequireHttps = true });

                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = issuer,
                    ValidateAudience = true,
                    ValidAudience = Audience,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    RequireSignedTokens = true,
                    RequireExpirationTime = true,
                    ClockSkew = TimeSpan.FromSeconds(30),
                    NameClaimType = SupabaseClaims.Subject,
                };
            });

        return services;
    }
}
