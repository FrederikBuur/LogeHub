using LogeHub.Api.Shared.Evenings;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Evenings;

public static class GetEvening
{
    public static async Task<Results<Ok<EveningResponse>, NotFound>> Handle(
        Guid id, EveningRepository evenings, CancellationToken cancellationToken)
    {
        var evening = await evenings.GetByIdAsync(id, cancellationToken);
        return evening is null ? TypedResults.NotFound() : TypedResults.Ok(EveningResponse.From(evening));
    }
}
