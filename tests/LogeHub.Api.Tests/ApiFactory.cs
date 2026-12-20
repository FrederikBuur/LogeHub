using LogeHub.Api.Features.Photos;
using LogeHub.Api.Tests;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Npgsql;
using Testcontainers.PostgreSql;

[assembly: AssemblyFixture(typeof(ApiFactory))]

namespace LogeHub.Api.Tests;

/// <summary>
/// Runs the API in memory against a real PostgreSQL in a container.
/// Supabase's <c>auth.users</c> table is stubbed with the columns the API reads,
/// and tokens are signed with a test key instead of Supabase's keys.
/// Supabase Storage is replaced by <see cref="Photos"/>.
/// </summary>
public sealed class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string AllowedOrigin = "https://web.example.test";

    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();

    /// <summary>The photos <c>IPhotoStorage</c> returns.</summary>
    public FakePhotoStorage Photos { get; } = new();

    public async ValueTask InitializeAsync()
    {
        await _postgres.StartAsync();
        await ExecuteSqlAsync("""
            CREATE SCHEMA auth;
            CREATE TABLE auth.users (id uuid PRIMARY KEY, invited_at timestamptz NULL);
            """);
    }

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        await _postgres.DisposeAsync();
    }

    /// <summary>Adds a Supabase user to the stubbed <c>auth.users</c> table.</summary>
    public Task AddSupabaseUserAsync(Guid id, bool invited) =>
        ExecuteSqlAsync(
            "INSERT INTO auth.users (id, invited_at) VALUES (@id, @invitedAt)",
            new NpgsqlParameter("id", id),
            new NpgsqlParameter("invitedAt", invited ? DateTimeOffset.UtcNow : DBNull.Value));

    public async Task ExecuteSqlAsync(string sql, params NpgsqlParameter[] parameters)
    {
        await using var connection = new NpgsqlConnection(_postgres.GetConnectionString());
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        command.Parameters.AddRange(parameters);
        await command.ExecuteNonQueryAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Database", _postgres.GetConnectionString());
        builder.UseSetting("Supabase:Url", TestTokens.SupabaseUrl);
        builder.UseSetting("Cors:AllowedOrigins:0", AllowedOrigin);

        builder.ConfigureServices(services =>
        {
            services.PostConfigure<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme, options =>
            {
                var configuration = new OpenIdConnectConfiguration { Issuer = TestTokens.Issuer };
                configuration.SigningKeys.Add(TestTokens.SigningKey);
                options.ConfigurationManager = new StaticConfigurationManager<OpenIdConnectConfiguration>(configuration);
            });
            services.RemoveAll<IPhotoStorage>();
            services.AddSingleton<IPhotoStorage>(Photos);
        });
    }
}

/// <summary>Stands in for Supabase Storage in integration tests.</summary>
public sealed class FakePhotoStorage : IPhotoStorage
{
    public IReadOnlyList<Photo> Photos { get; set; } = [];

    public TimeSpan? LastUrlLifetime { get; private set; }

    public Task<IReadOnlyList<Photo>> GetPhotosAsync(TimeSpan urlLifetime, CancellationToken cancellationToken)
    {
        LastUrlLifetime = urlLifetime;
        return Task.FromResult(Photos);
    }
}
