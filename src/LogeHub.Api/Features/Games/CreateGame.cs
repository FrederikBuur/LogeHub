using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Games;
using LogeHub.Api.Shared.Http;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Games;

/// <summary>Adds a game. Any member can add one; two games cannot have the same name.</summary>
public static class CreateGame
{
    public static async Task<Results<Created<GameResponse>, ValidationProblem, ProblemHttpResult>> Handle(
        GameRequest request,
        CurrentMember currentMember,
        GameRepository games,
        TimeProvider timeProvider,
        CancellationToken cancellationToken)
    {
        var (errors, valid) = request.Validate();
        if (errors is not null)
        {
            return TypedResults.ValidationProblem(errors);
        }

        var member = currentMember.Member;
        var now = timeProvider.GetUtcNow();
        var game = new Game
        {
            Id = Guid.NewGuid(),
            Name = valid!.Name,
            Players = valid.Players,
            Rules = valid.Rules,
            CreatedByMemberId = member.Id,
            CreatedAt = now,
            UpdatedByMemberId = member.Id,
            UpdatedBy = member,
            UpdatedAt = now,
        };

        if (!await games.AddAsync(game, cancellationToken))
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.NameTaken);
        }

        return TypedResults.Created($"/api/games/{game.Id}", GameResponse.For(game));
    }
}
