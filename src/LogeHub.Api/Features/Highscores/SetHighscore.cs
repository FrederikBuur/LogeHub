using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Highscores;
using LogeHub.Api.Shared.Http;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Highscores;

public sealed record HighscoreRequest(int? Score);

/// <summary>
/// Saves the signed-in member's score if it beats their record, and returns the records as they are afterwards.
/// The score comes from the browser and is trusted. See docs/features/side-runner.md.
/// </summary>
public static class SetHighscore
{
    public static async Task<Results<Ok<IReadOnlyList<HighscoreResponse>>, NotFound, ValidationProblem>> Handle(
        string game,
        HighscoreRequest request,
        CurrentMember currentMember,
        HighscoreRepository highscores,
        TimeProvider timeProvider,
        CancellationToken cancellationToken)
    {
        if (!HighscoreGames.Exists(game))
        {
            return TypedResults.NotFound();
        }

        var error = request.Score switch
        {
            null => ValidationCodes.Required,
            < 1 => ValidationCodes.Min,
            > Highscore.ScoreMax => ValidationCodes.Max,
            _ => null,
        };
        if (error is not null)
        {
            return TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["score"] = [error] });
        }

        await highscores.SetIfBetterAsync(
            new Highscore
            {
                Game = game,
                MemberId = currentMember.Member.Id,
                Score = request.Score!.Value,
                AchievedAt = timeProvider.GetUtcNow(),
            },
            cancellationToken);
        return TypedResults.Ok(HighscoreResponse.ForAll(await highscores.GetForGameAsync(game, cancellationToken)));
    }
}
