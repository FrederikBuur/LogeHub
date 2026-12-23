using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Http;
using LogeHub.Api.Shared.Members;
using LogeHub.Api.Shared.Time;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Evenings;

/// <summary>
/// Updates an evening's date, host, season and theme, or an event's date, name and place. Past ones can be edited too.
/// The type cannot be changed.
/// A member who may not see the theme yet can change the rest, except moving the evening into the past; the theme is then kept as it is.
/// Changing the host of an evening that has not been held clears the theme, so it cannot leak to the new host.
/// Changing the date clears the answers to whether members are coming.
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

        if (request.Type is not null && request.Type != evening.Type)
        {
            return TypeErrors.NotAllowed();
        }

        var memberId = currentMember.Member.Id;
        var today = DanishTime.Today(timeProvider);
        var oldDate = evening.Date;
        var errors = evening.Type == EveningTypes.Event
            ? ApplyEvent(evening, request)
            : await ApplyEveningAsync(evening, request, memberId, today, members, cancellationToken);
        if (errors is not null)
        {
            return errors;
        }

        evening.UpdatedAt = timeProvider.GetUtcNow();

        var saved = evening.Date == oldDate
            ? await evenings.SaveAsync(cancellationToken)
            : await evenings.SaveWithNewDateAsync(evening, cancellationToken);
        if (!saved)
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.DateTaken);
        }

        return TypedResults.Ok(EveningResponse.For(evening, memberId, today));
    }

    /// <summary>Copies the request to the event, or returns what is wrong with it.</summary>
    private static ValidationProblem? ApplyEvent(Evening evening, EveningRequest request)
    {
        var (errors, valid) = request.ValidateEvent();
        if (errors is not null)
        {
            return TypedResults.ValidationProblem(errors);
        }

        evening.Date = valid!.Date;
        evening.Name = valid.Name;
        evening.Place = valid.Place;
        return null;
    }

    /// <summary>Copies the request to the evening, or returns what is wrong with it.</summary>
    private static async Task<ValidationProblem?> ApplyEveningAsync(
        Evening evening, EveningRequest request, Guid memberId, DateOnly today, MemberRepository members, CancellationToken cancellationToken)
    {
        var (errors, valid) = await request.ValidateAsync(members, cancellationToken);
        if (errors is not null)
        {
            return TypedResults.ValidationProblem(errors);
        }

        var mayEditTheme = evening.IsThemeVisibleTo(memberId, today);
        // A new host of a secret evening picks their own theme, so the old one cannot leak to them.
        var resetTheme = valid!.Host.Id != evening.HostMemberId && evening.Date >= today;
        if ((!mayEditTheme || resetTheme) && valid.Theme is not null)
        {
            return ThemeErrors.NotAllowed();
        }

        // Moving a secret evening into the past would show its theme to the member who moved it.
        if (!mayEditTheme && valid.Date < today)
        {
            return TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["date"] = [ValidationCodes.NotAllowed] });
        }

        evening.Date = valid.Date;
        evening.HostMemberId = valid.Host.Id;
        evening.Host = valid.Host;
        if (resetTheme)
        {
            evening.Theme = null;
        }
        else if (mayEditTheme)
        {
            evening.Theme = valid.Theme;
        }

        evening.Season = valid.Season;
        return null;
    }
}
