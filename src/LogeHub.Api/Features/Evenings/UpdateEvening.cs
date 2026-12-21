using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Http;
using LogeHub.Api.Shared.Members;
using LogeHub.Api.Shared.Time;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Evenings;

/// <summary>
/// Updates an evening's date, host, season and theme. Past evenings can be edited too.
/// A member who may not see the theme yet can change the rest; the theme is then kept as it is.
/// </summary>
public static class UpdateEvening
{
    public static async Task<Results<Ok<EveningResponse>, NotFound, ValidationProblem, ProblemHttpResult>> Handle(
        Guid id,
        EveningRequest request,
        CurrentMember currentMember,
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

        var memberId = currentMember.Member.Id;
        var today = DanishTime.Today(timeProvider);
        var mayEditTheme = evening.IsThemeVisibleTo(memberId, today);
        if (!mayEditTheme && valid!.Theme is not null)
        {
            return ThemeErrors.NotAllowed();
        }

        if (await evenings.IsDateTakenAsync(valid!.Date, exceptId: id, cancellationToken))
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.DateTaken);
        }

        evening.Date = valid.Date;
        evening.HostMemberId = valid.Host.Id;
        evening.Host = valid.Host;
        if (mayEditTheme)
        {
            evening.Theme = valid.Theme;
        }

        evening.Season = valid.Season;
        evening.UpdatedAt = timeProvider.GetUtcNow();

        if (!await evenings.SaveAsync(evening, cancellationToken))
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.DateTaken);
        }

        return TypedResults.Ok(EveningResponse.For(evening, memberId, today));
    }
}
