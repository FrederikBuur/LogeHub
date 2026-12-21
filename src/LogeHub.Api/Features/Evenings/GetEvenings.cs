using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Time;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Evenings;

/// <summary>All evenings, ordered by date, with secret themes hidden. The web app splits them into upcoming and past.</summary>
public static class GetEvenings
{
    public static async Task<Ok<IReadOnlyList<EveningResponse>>> Handle(
        EveningRepository evenings, CurrentMember currentMember, TimeProvider timeProvider, CancellationToken cancellationToken)
    {
        var all = await evenings.GetAllAsync(cancellationToken);
        var today = DanishTime.Today(timeProvider);
        var viewerId = currentMember.Member.Id;
        return TypedResults.Ok<IReadOnlyList<EveningResponse>>(all.Select(e => EveningResponse.For(e, viewerId, today)).ToList());
    }
}
