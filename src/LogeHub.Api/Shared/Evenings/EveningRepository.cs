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

    /// <summary>True if another evening than <paramref name="exceptId"/> falls on <paramref name="date"/>.</summary>
    public Task<bool> IsDateTakenAsync(DateOnly date, Guid? exceptId, CancellationToken cancellationToken) =>
        db.Evenings.AnyAsync(e => e.Date == date && e.Id != exceptId, cancellationToken);

    public async Task<bool> AddAsync(Evening evening, CancellationToken cancellationToken)
    {
        db.Evenings.Add(evening);
        return await SaveAsync(evening, cancellationToken);
    }

    /// <summary>
    /// Saves changes to a tracked evening. Returns false if another evening took the date first,
    /// which the unique index on <c>date</c> catches when two requests race.
    /// </summary>
    public async Task<bool> SaveAsync(Evening evening, CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            var entry = db.Entry(evening);
            if (entry.State == EntityState.Added)
            {
                entry.State = EntityState.Detached;
            }
            else
            {
                entry.CurrentValues.SetValues(entry.OriginalValues);
                entry.State = EntityState.Unchanged;
            }

            return false;
        }
    }

    public async Task DeleteAsync(Evening evening, CancellationToken cancellationToken)
    {
        db.Evenings.Remove(evening);
        await db.SaveChangesAsync(cancellationToken);
    }
}
