using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Http;
using LogeHub.Api.Shared.Members;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Evenings;

/// <summary>Creates an evening. Past dates are allowed, to record earlier evenings; taken dates are not.</summary>
public static class CreateEvening
{
    public static async Task<Results<Created<EveningResponse>, ValidationProblem, ProblemHttpResult>> Handle(
        EveningRequest request,
        CurrentMember currentMember,
        MemberRepository members,
        EveningRepository evenings,
        TimeProvider timeProvider,
        CancellationToken cancellationToken)
    {
        var (errors, valid) = await request.ValidateAsync(members, cancellationToken);
        if (errors is not null)
        {
            return TypedResults.ValidationProblem(errors);
        }

        if (await evenings.IsDateTakenAsync(valid!.Date, exceptId: null, cancellationToken))
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.DateTaken);
        }

        var now = timeProvider.GetUtcNow();
        var evening = new Evening
        {
            Id = Guid.NewGuid(),
            Date = valid.Date,
            HostMemberId = valid.Host.Id,
            Host = valid.Host,
            Theme = valid.Theme,
            Season = valid.Season,
            CreatedByMemberId = currentMember.Member.Id,
            CreatedAt = now,
            UpdatedAt = now,
        };

        if (!await evenings.AddAsync(evening, cancellationToken))
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.DateTaken);
        }

        return TypedResults.Created($"/api/evenings/{evening.Id}", EveningResponse.From(evening));
    }
}
