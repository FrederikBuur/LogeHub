using LogeHub.Api.Shared.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace LogeHub.Api.Shared.Members;

public sealed class MemberRepository(AppDbContext db, TimeProvider timeProvider)
{
    public Task<Member?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        db.Members.SingleOrDefaultAsync(m => m.Id == id, cancellationToken);

    /// <summary>Members who have entered their name, sorted by name.</summary>
    public async Task<IReadOnlyList<Member>> GetNamedAsync(CancellationToken cancellationToken) =>
        await db.Members.AsNoTracking().Where(m => m.Name != null).OrderBy(m => m.Name).ToListAsync(cancellationToken);

    /// <summary>
    /// True if the Supabase user was invited. Reads Supabase's own <c>auth.users</c> table,
    /// which lives in the same database but is not part of LogeHub's EF Core model.
    /// </summary>
    public async Task<bool> WasInvitedAsync(Guid userId, CancellationToken cancellationToken)
    {
        var invited = await db.Database
            .SqlQuery<bool>($"SELECT (invited_at IS NOT NULL) AS \"Value\" FROM auth.users WHERE id = {userId}")
            .ToListAsync(cancellationToken);

        return invited is [true];
    }

    /// <summary>
    /// Creates the member row. If a parallel request created it first, the existing row is returned.
    /// </summary>
    public async Task<Member> AddAsync(Guid id, string email, CancellationToken cancellationToken)
    {
        var member = new Member { Id = id, Email = email, CreatedAt = timeProvider.GetUtcNow() };
        db.Members.Add(member);

        try
        {
            await db.SaveChangesAsync(cancellationToken);
            return member;
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            db.Entry(member).State = EntityState.Detached;
            return await db.Members.SingleAsync(m => m.Id == id, cancellationToken);
        }
    }

    public async Task SetNameAsync(Member member, string name, CancellationToken cancellationToken)
    {
        member.Name = name;
        await db.SaveChangesAsync(cancellationToken);
    }
}
