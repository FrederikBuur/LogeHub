using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Http;
using LogeHub.Api.Shared.Rsvps;
using LogeHub.Api.Shared.Time;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Rsvps;

public sealed record RsvpRequest(bool? Coming);

/// <summary>
/// Sets the signed-in member's own answer for an evening or event, through the date itself.
/// The host is always coming and cannot answer.
/// </summary>
public static class SetRsvp
{
    public static async Task<Results<NoContent, NotFound, ValidationProblem, ProblemHttpResult>> Handle(
        Guid eveningId,
        RsvpRequest request,
        CurrentMember currentMember,
        EveningRepository evenings,
        RsvpRepository rsvps,
        TimeProvider timeProvider,
        CancellationToken cancellationToken)
    {
        if (request.Coming is not { } coming)
        {
            return TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["coming"] = [ValidationCodes.Required] });
        }

        var evening = await evenings.GetByIdAsync(eveningId, cancellationToken);
        if (evening is null)
        {
            return TypedResults.NotFound();
        }

        if (evening.Date < DanishTime.Today(timeProvider))
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.EveningInPast);
        }

        var memberId = currentMember.Member.Id;
        if (evening.HostMemberId == memberId)
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.HostIsComing);
        }

        await rsvps.SetAsync(
            new Rsvp { EveningId = eveningId, MemberId = memberId, Coming = coming, UpdatedAt = timeProvider.GetUtcNow() },
            cancellationToken);
        return TypedResults.NoContent();
    }
}
