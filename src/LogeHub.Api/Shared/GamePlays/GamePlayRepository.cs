using LogeHub.Api.Shared.Data;
using Microsoft.EntityFrameworkCore;

namespace LogeHub.Api.Shared.GamePlays;

public sealed class GamePlayRepository(AppDbContext db)
{
    /// <summary>
    /// Counts one play for each member. One upsert, so plays from two devices at once are both counted.
    /// The ids must be distinct. They are sorted so that two plays at once lock the rows in the same order.
    /// </summary>
    public Task AddPlayAsync(string game, Guid[] memberIds, CancellationToken cancellationToken) =>
        db.Database.ExecuteSqlAsync(
            $"""
            INSERT INTO game_plays (game, member_id, count)
            SELECT {game}, member_id, 1 FROM unnest({memberIds}) AS member_id ORDER BY member_id
            ON CONFLICT (game, member_id) DO UPDATE SET count = game_plays.count + 1
            """,
            cancellationToken);
}
