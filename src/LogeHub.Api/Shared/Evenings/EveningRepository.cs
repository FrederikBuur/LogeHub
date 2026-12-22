using LogeHub.Api.Shared.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace LogeHub.Api.Shared.Evenings;

public sealed class EveningRepository(AppDbContext db)
{
    public async Task<IReadOnlyList<Evening>> GetAllAsync(CancellationToken cancellationToken) =>
        await db.Evenings.AsNoTracking().Include(e => e.Host).OrderBy(e => e.Date).ToListAsync(cancellationToken);

    public Task<Evening?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        db.Evenings.Include(e => e.Host).SingleOrDefaultAsync(e => e.Id == id, cancellationToken);

    public async Task<bool> AddAsync(Evening evening, CancellationToken cancellationToken)
    {
        db.Evenings.Add(evening);
        return await SaveAsync(cancellationToken);
    }

    /// <summary>
    /// Saves changes to a tracked evening. Returns false if another evening has the date,
    /// which the unique index on <c>date</c> catches. The request ends right after, so the failed changes are not undone.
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

    /// <summary>Deletes an evening. Returns false if it has jokes, which the foreign key from <c>jokes</c> catches.</summary>
    public async Task<bool> DeleteAsync(Evening evening, CancellationToken cancellationToken)
    {
        db.Evenings.Remove(evening);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            return true;
        }
        // PostgreSQL 18 reports a restricting foreign key as a restrict violation, earlier versions as a foreign key violation.
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.ForeignKeyViolation or PostgresErrorCodes.RestrictViolation
        })
        {
            return false;
        }
    }
}
