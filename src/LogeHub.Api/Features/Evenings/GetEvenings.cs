using LogeHub.Api.Shared.Evenings;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Evenings;

/// <summary>All evenings, ordered by date. The web app splits them into upcoming and past.</summary>
public static class GetEvenings
{
    public static async Task<Ok<IReadOnlyList<EveningResponse>>> Handle(EveningRepository evenings, CancellationToken cancellationToken)
    {
        var all = await evenings.GetAllAsync(cancellationToken);
        return TypedResults.Ok<IReadOnlyList<EveningResponse>>(all.Select(EveningResponse.From).ToList());
    }
}
