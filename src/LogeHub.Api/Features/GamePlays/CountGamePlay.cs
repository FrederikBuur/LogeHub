using LogeHub.Api.Shared.GamePlays;
using LogeHub.Api.Shared.Http;
using LogeHub.Api.Shared.Members;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.GamePlays;

public sealed record GamePlayRequest(IReadOnlyList<Guid>? MemberIds);

/// <summary>
/// Counts one play of a game for each of the given members, who may share one screen.
/// The play comes from the browser and is trusted. See docs/features/game-plays.md.
/// </summary>
public static class CountGamePlay
{
    public static async Task<Results<NoContent, NotFound, ValidationProblem>> Handle(
        string game,
        GamePlayRequest request,
        MemberRepository members,
        GamePlayRepository gamePlays,
        CancellationToken cancellationToken)
    {
        if (!PlayableGames.Exists(game))
        {
            return TypedResults.NotFound();
        }

        if (request.MemberIds is not { Count: > 0 })
        {
            return Invalid(ValidationCodes.Required);
        }

        var memberIds = request.MemberIds.Distinct().ToArray();
        var known = (await members.GetNamedAsync(cancellationToken)).Select(m => m.Id);
        if (memberIds.Except(known).Any())
        {
            return Invalid(ValidationCodes.NotFound);
        }

        await gamePlays.AddPlayAsync(game, memberIds, cancellationToken);
        return TypedResults.NoContent();
    }

    private static ValidationProblem Invalid(string code) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["memberIds"] = [code] });
}
