namespace LogeHub.Api.Shared.Http;

/// <summary>
/// In production the web app and the API are on different origins, so the API allows the
/// origins in <c>Cors:AllowedOrigins</c>. Locally the list is empty: Vite proxies <c>/api</c>.
/// </summary>
public static class Cors
{
    public static IServiceCollection AddLogeHubCors(this IServiceCollection services, IConfiguration configuration)
    {
        var origins = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];

        services.AddCors(options => options.AddDefaultPolicy(policy => policy
            .WithOrigins(origins)
            .WithHeaders("Authorization", "Content-Type")
            .WithMethods("GET", "POST", "PUT", "DELETE")));

        return services;
    }
}
