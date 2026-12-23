using LogeHub.Api.Shared.Data;
using Microsoft.EntityFrameworkCore;

namespace LogeHub.Api.Shared.Highscores;

public sealed class HighscoreRepository(AppDbContext db)
{
    /// <summary>The records for a game with their members, best first. On a tie, whoever got there first is on top.</summary>
    public async Task<IReadOnlyList<Highscore>> GetForGameAsync(string game, CancellationToken cancellationToken) =>
        await db.Highscores.AsNoTracking()
            .Include(h => h.Member)
            .Where(h => h.Game == game)
            .OrderByDescending(h => h.Score)
            .ThenBy(h => h.AchievedAt)
            .ToListAsync(cancellationToken);

    /// <summary>Saves the score if it beats the member's record. One upsert, so two devices at once cannot lose the best one.</summary>
    public Task SetIfBetterAsync(Highscore highscore, CancellationToken cancellationToken) =>
        db.Database.ExecuteSqlAsync(
            $"""
            INSERT INTO highscores (game, member_id, score, achieved_at)
            VALUES ({highscore.Game}, {highscore.MemberId}, {highscore.Score}, {highscore.AchievedAt})
            ON CONFLICT (game, member_id) DO UPDATE SET score = excluded.score, achieved_at = excluded.achieved_at
            WHERE excluded.score > highscores.score
            """,
            cancellationToken);
}
