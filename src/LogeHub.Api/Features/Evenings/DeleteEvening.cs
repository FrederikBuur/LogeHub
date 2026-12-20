using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Http;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Evenings;

/// <summary>
/// Deletes an evening created by mistake. Past evenings are the lodge's history and cannot be deleted;
/// an evening can still be deleted on its own date.
/// </summary>
public static class DeleteEvening
{
    private static readonly TimeZoneInfo DanishTime = TimeZoneInfo.FindSystemTimeZoneById("Europe/Copenhagen");

    public static async Task<Results<NoContent, NotFound, ProblemHttpResult>> Handle(
        Guid id, EveningRepository evenings, TimeProvider timeProvider, CancellationToken cancellationToken)
    {
        var evening = await evenings.GetByIdAsync(id, cancellationToken);
        if (evening is null)
        {
            return TypedResults.NotFound();
        }

        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(timeProvider.GetUtcNow(), DanishTime).DateTime);
        if (evening.Date < today)
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.EveningInPast);
        }

        await evenings.DeleteAsync(evening, cancellationToken);
        return TypedResults.NoContent();
    }
}
