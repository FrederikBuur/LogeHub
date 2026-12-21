using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Games;
using LogeHub.Api.Shared.Http;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Games;

/// <summary>Updates a game's name, players and rules. Any member can edit any game.</summary>
public static class UpdateGame
{
    public static async Task<Results<Ok<GameResponse>, NotFound, ValidationProblem, ProblemHttpResult>> Handle(
        Guid id,
        GameRequest request,
        CurrentMember currentMember,
        GameRepository games,
        TimeProvider timeProvider,
        CancellationToken cancellationToken)
    {
        var game = await games.GetByIdAsync(id, cancellationToken);
        if (game is null)
        {
            return TypedResults.NotFound();
        }

        var (errors, valid) = request.Validate();
        if (errors is not null)
        {
            return TypedResults.ValidationProblem(errors);
        }

        game.Name = valid!.Name;
        game.Players = valid.Players;
        game.Rules = valid.Rules;
        game.UpdatedByMemberId = currentMember.Member.Id;
        game.UpdatedBy = currentMember.Member;
        game.UpdatedAt = timeProvider.GetUtcNow();

        if (!await games.SaveAsync(cancellationToken))
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.NameTaken);
        }

        return TypedResults.Ok(GameResponse.For(game));
    }
}
