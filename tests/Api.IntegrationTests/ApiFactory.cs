using LogeHub.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Testcontainers.PostgreSql;

namespace LogeHub.Api.IntegrationTests;

/// <summary>Runs the real API against a real Postgres in a container, with test-signed JWTs.</summary>
public sealed class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly PostgreSqlContainer _database = new PostgreSqlBuilder("postgres:17").Build();

    public TestTokens Tokens { get; } = new();

    public async ValueTask InitializeAsync()
    {
        await _database.StartAsync();

        // The test fixture prepares the schema; the API itself never migrates at startup.
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<LogeHubDbContext>();
        if (db.Database.GetMigrations().Any())
        {
            await db.Database.MigrateAsync();
        }
        else
        {
            await db.Database.EnsureCreatedAsync();
        }
    }

    public HttpClient CreateClientFor(Guid userId, string? email = "member@example.dk")
    {
        var client = CreateClient();
        client.DefaultRequestHeaders.Authorization = new("Bearer", Tokens.Create(userId, email));
        return client;
    }

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        await _database.DisposeAsync();
        Tokens.Dispose();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:LogeHub", _database.GetConnectionString());
        builder.UseSetting("Supabase:Url", TestTokens.SupabaseUrl);

        builder.ConfigureTestServices(services =>
            services.PostConfigure<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme, options =>
            {
                // Validate against the test key instead of fetching Supabase's JWKS.
                options.ConfigurationManager = null;
                options.TokenValidationParameters.IssuerSigningKey = Tokens.SigningKey;
            }));
    }
}
