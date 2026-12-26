using LogeHub.Api.Shared.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace LogeHub.Api.Shared.Games;

public sealed class GameRepository(AppDbContext db)
{
    /// <summary>All games, sorted by name, without who last changed them.</summary>
    public async Task<IReadOnlyList<Game>> GetAllAsync(CancellationToken cancellationToken) =>
        await db.Games.AsNoTracking().OrderBy(g => g.Name.ToLower()).ToListAsync(cancellationToken);

    public Task<Game?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        db.Games.Include(g => g.UpdatedBy).SingleOrDefaultAsync(g => g.Id == id, cancellationToken);

    public async Task<bool> AddAsync(Game game, CancellationToken cancellationToken)
    {
        db.Games.Add(game);
        return await SaveAsync(cancellationToken);
    }

    /// <summary>
    /// Saves changes to a tracked game. Returns false if another game has the name,
    /// which the unique index on <c>lower(name)</c> catches. The request ends right after, so the failed changes are not undone.
    /// </summary>
    public async Task<bool> SaveAsync(CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return false;
        }
    }

    public async Task DeleteAsync(Game game, CancellationToken cancellationToken)
    {
        db.Games.Remove(game);
        await db.SaveChangesAsync(cancellationToken);
    }
}
