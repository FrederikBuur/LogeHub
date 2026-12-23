using LogeHub.Api.Shared.Highscores;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Highscores;

/// <summary>The members' records for a game, best first.</summary>
public static class GetHighscores
{
    public static async Task<Results<Ok<IReadOnlyList<HighscoreResponse>>, NotFound>> Handle(
        string game,
        HighscoreRepository highscores,
        CancellationToken cancellationToken)
    {
        if (!HighscoreGames.Exists(game))
        {
            return TypedResults.NotFound();
        }

        return TypedResults.Ok(HighscoreResponse.ForAll(await highscores.GetForGameAsync(game, cancellationToken)));
    }
}
