using LogeHub.Api.Shared.Games;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Games;

/// <summary>Deletes a game. Any member can delete any game.</summary>
public static class DeleteGame
{
    public static async Task<Results<NoContent, NotFound>> Handle(Guid id, GameRepository games, CancellationToken cancellationToken)
    {
        var game = await games.GetByIdAsync(id, cancellationToken);
        if (game is null)
        {
            return TypedResults.NotFound();
        }

        await games.DeleteAsync(game, cancellationToken);
        return TypedResults.NoContent();
    }
}
