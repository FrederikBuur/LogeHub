using Microsoft.EntityFrameworkCore;

namespace LogeHub.Api.Shared.Data;

public static class DatabaseMigration
{
    /// <summary>Applies pending EF Core migrations on startup.</summary>
    public static async Task MigrateDatabaseAsync(this WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Database.MigrateAsync();
    }
}
