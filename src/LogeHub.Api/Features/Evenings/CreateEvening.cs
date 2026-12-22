using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Http;
using LogeHub.Api.Shared.Members;
using LogeHub.Api.Shared.Time;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Evenings;

/// <summary>
/// Creates an evening or an event. Past dates are allowed, to record earlier evenings; taken dates are not.
/// Anyone can create an evening for a host, but only the host can set a theme that is still secret.
/// </summary>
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
        return request.Type switch
        {
            null or EveningTypes.Evening => await CreateAsync(request, currentMember, members, evenings, timeProvider, cancellationToken),
            EveningTypes.Event => await CreateEventAsync(request, currentMember, evenings, timeProvider, cancellationToken),
            _ => TypeErrors.NotAllowed(),
        };
    }

    private static async Task<Results<Created<EveningResponse>, ValidationProblem, ProblemHttpResult>> CreateAsync(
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

        var memberId = currentMember.Member.Id;
        var today = DanishTime.Today(timeProvider);
        if (valid!.Theme is not null && !Evening.IsThemeVisible(valid.Host.Id, valid.Date, memberId, today))
        {
            return ThemeErrors.NotAllowed();
        }

        var now = timeProvider.GetUtcNow();
        var evening = new Evening
        {
            Id = Guid.NewGuid(),
            Type = EveningTypes.Evening,
            Date = valid.Date,
            HostMemberId = valid.Host.Id,
            Host = valid.Host,
            Theme = valid.Theme,
            Season = valid.Season,
            CreatedByMemberId = memberId,
            CreatedAt = now,
            UpdatedAt = now,
        };

        return await SaveAsync(evening, memberId, today, evenings, cancellationToken);
    }

    private static async Task<Results<Created<EveningResponse>, ValidationProblem, ProblemHttpResult>> CreateEventAsync(
        EveningRequest request,
        CurrentMember currentMember,
        EveningRepository evenings,
        TimeProvider timeProvider,
        CancellationToken cancellationToken)
    {
        var (errors, valid) = request.ValidateEvent();
        if (errors is not null)
        {
            return TypedResults.ValidationProblem(errors);
        }

        var memberId = currentMember.Member.Id;
        var now = timeProvider.GetUtcNow();
        var evening = new Evening
        {
            Id = Guid.NewGuid(),
            Type = EveningTypes.Event,
            Date = valid!.Date,
            Name = valid.Name,
            Place = valid.Place,
            CreatedByMemberId = memberId,
            CreatedAt = now,
            UpdatedAt = now,
        };

        return await SaveAsync(evening, memberId, DanishTime.Today(timeProvider), evenings, cancellationToken);
    }

    private static async Task<Results<Created<EveningResponse>, ValidationProblem, ProblemHttpResult>> SaveAsync(
        Evening evening, Guid memberId, DateOnly today, EveningRepository evenings, CancellationToken cancellationToken)
    {
        if (!await evenings.AddAsync(evening, cancellationToken))
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.DateTaken);
        }

        return TypedResults.Created($"/api/evenings/{evening.Id}", EveningResponse.For(evening, memberId, today));
    }
}
