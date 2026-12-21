using LogeHub.Api.Shared.Games;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Games;

/// <summary>All games, sorted by name, without their rules.</summary>
public static class GetGames
{
    public static async Task<Ok<IReadOnlyList<GameSummaryResponse>>> Handle(GameRepository games, CancellationToken cancellationToken)
    {
        var all = await games.GetAllAsync(cancellationToken);
        return TypedResults.Ok<IReadOnlyList<GameSummaryResponse>>(all.Select(GameSummaryResponse.For).ToList());
    }
}
