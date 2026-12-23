using LogeHub.Api.Shared.Data;
using Microsoft.EntityFrameworkCore;

namespace LogeHub.Api.Shared.Rsvps;

public sealed class RsvpRepository(AppDbContext db)
{
    /// <summary>The answers for evenings and events on the date or later.</summary>
    public async Task<IReadOnlyList<Rsvp>> GetFromDateAsync(DateOnly date, CancellationToken cancellationToken) =>
        await db.Rsvps.AsNoTracking()
            .Where(r => db.Evenings.Any(e => e.Id == r.EveningId && e.Date >= date))
            .ToListAsync(cancellationToken);

    /// <summary>Saves the member's answer, replacing any earlier one. One upsert, so a double tap cannot fail.</summary>
    public Task SetAsync(Rsvp rsvp, CancellationToken cancellationToken) =>
        db.Database.ExecuteSqlAsync(
            $"""
            INSERT INTO rsvps (evening_id, member_id, coming, updated_at)
            VALUES ({rsvp.EveningId}, {rsvp.MemberId}, {rsvp.Coming}, {rsvp.UpdatedAt})
            ON CONFLICT (evening_id, member_id) DO UPDATE SET coming = excluded.coming, updated_at = excluded.updated_at
            """,
            cancellationToken);
}
