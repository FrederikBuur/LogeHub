using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Http;
using LogeHub.Api.Shared.Time;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Evenings;

/// <summary>
/// Deletes an evening created by mistake. Past evenings are the lodge's history and cannot be deleted;
/// an evening can still be deleted on its own date,
/// unless it has jokes.
/// </summary>
public static class DeleteEvening
{
    public static async Task<Results<NoContent, NotFound, ProblemHttpResult>> Handle(
        Guid id, EveningRepository evenings, TimeProvider timeProvider, CancellationToken cancellationToken)
    {
        var evening = await evenings.GetByIdAsync(id, cancellationToken);
        if (evening is null)
        {
            return TypedResults.NotFound();
        }

        if (evening.Date < DanishTime.Today(timeProvider))
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.EveningInPast);
        }

        if (!await evenings.DeleteAsync(evening, cancellationToken))
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.EveningHasJokes);
        }

        return TypedResults.NoContent();
    }
}
