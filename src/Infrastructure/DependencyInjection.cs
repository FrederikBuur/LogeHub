using LogeHub.Application.Abstractions;
using LogeHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace LogeHub.Infrastructure;

public static class DependencyInjection
{
    /// <summary>
    /// Registers persistence. The connection string is resolved lazily so the app can start
    /// without one (for example during build-time OpenAPI generation).
    /// </summary>
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        Func<IServiceProvider, string> connectionString)
    {
        ArgumentNullException.ThrowIfNull(connectionString);

        services.AddScoped<AuditInterceptor>();
        services.AddDbContext<LogeHubDbContext>((provider, options) => options
            .UseNpgsql(connectionString(provider))
            .AddInterceptors(provider.GetRequiredService<AuditInterceptor>()));

        services.AddScoped<IUnitOfWork>(provider => provider.GetRequiredService<LogeHubDbContext>());
        services.AddScoped(typeof(IRepository<>), typeof(Repository<>));

        return services;
    }
}
