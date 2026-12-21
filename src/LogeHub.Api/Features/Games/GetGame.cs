using LogeHub.Api.Shared.Games;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Games;

public static class GetGame
{
    public static async Task<Results<Ok<GameResponse>, NotFound>> Handle(Guid id, GameRepository games, CancellationToken cancellationToken)
    {
        var game = await games.GetByIdAsync(id, cancellationToken);
        return game is null ? TypedResults.NotFound() : TypedResults.Ok(GameResponse.For(game));
    }
}
