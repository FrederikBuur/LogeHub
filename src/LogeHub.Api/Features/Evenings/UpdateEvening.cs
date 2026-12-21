using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Http;
using LogeHub.Api.Shared.Members;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Evenings;

/// <summary>Updates an evening's date, host and theme. Past evenings can be edited too.</summary>
public static class UpdateEvening
{
    public static async Task<Results<Ok<EveningResponse>, NotFound, ValidationProblem, ProblemHttpResult>> Handle(
        Guid id,
        EveningRequest request,
        MemberRepository members,
        EveningRepository evenings,
        TimeProvider timeProvider,
        CancellationToken cancellationToken)
    {
        var evening = await evenings.GetByIdAsync(id, cancellationToken);
        if (evening is null)
        {
            return TypedResults.NotFound();
        }

        var (errors, valid) = await request.ValidateAsync(members, cancellationToken);
        if (errors is not null)
        {
            return TypedResults.ValidationProblem(errors);
        }

        if (await evenings.IsDateTakenAsync(valid!.Date, exceptId: id, cancellationToken))
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.DateTaken);
        }

        evening.Date = valid.Date;
        evening.HostMemberId = valid.Host.Id;
        evening.Host = valid.Host;
        evening.Theme = valid.Theme;
        evening.Season = valid.Season;
        evening.UpdatedAt = timeProvider.GetUtcNow();

        if (!await evenings.SaveAsync(evening, cancellationToken))
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.DateTaken);
        }

        return TypedResults.Ok(EveningResponse.From(evening));
    }
}
