using LogeHub.Api.Shared.Data;
using Microsoft.EntityFrameworkCore;

namespace LogeHub.Api.Shared.Jokes;

public sealed class JokeRepository(AppDbContext db)
{
    /// <summary>All jokes, oldest first.</summary>
    public async Task<IReadOnlyList<Joke>> GetAllAsync(CancellationToken cancellationToken) =>
        await db.Jokes.AsNoTracking().Include(j => j.SaidBy).OrderBy(j => j.CreatedAt).ToListAsync(cancellationToken);

    public Task<Joke?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        db.Jokes.Include(j => j.SaidBy).SingleOrDefaultAsync(j => j.Id == id, cancellationToken);

    public async Task AddAsync(Joke joke, CancellationToken cancellationToken)
    {
        db.Jokes.Add(joke);
        await db.SaveChangesAsync(cancellationToken);
    }

    public Task SaveAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);

    public async Task DeleteAsync(Joke joke, CancellationToken cancellationToken)
    {
        db.Jokes.Remove(joke);
        await db.SaveChangesAsync(cancellationToken);
    }
}
