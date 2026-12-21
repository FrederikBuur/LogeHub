using LogeHub.Api.Features.Members;
using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Http;
using LogeHub.Api.Shared.Members;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Evenings;

public static class EveningsEndpoints
{
    public static IEndpointRouteBuilder MapEveningsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/evenings").RequireMember().RequireName();

        group.MapGet("/", GetEvenings.Handle);
        group.MapGet("/{id:guid}", GetEvening.Handle);
        group.MapPost("/", CreateEvening.Handle);
        group.MapPut("/{id:guid}", UpdateEvening.Handle);
        group.MapDelete("/{id:guid}", DeleteEvening.Handle);

        return app;
    }
}

/// <param name="Theme">Null when there is none, or when it is hidden from the viewer.</param>
/// <param name="ThemeHidden">True when the theme is a secret the viewer may not see yet.</param>
public sealed record EveningResponse(Guid Id, DateOnly Date, string? Theme, bool ThemeHidden, int Season, MemberResponse Host)
{
    public static EveningResponse For(Evening evening, Guid viewerId, DateOnly today)
    {
        var visible = evening.IsThemeVisibleTo(viewerId, today);
        return new(
            evening.Id,
            evening.Date,
            visible ? evening.Theme : null,
            !visible,
            evening.Season,
            new MemberResponse(evening.Host.Id, evening.Host.Name!));
    }
}

/// <summary>The body of create and update.</summary>
public sealed record EveningRequest(DateOnly? Date, Guid? HostMemberId, string? Theme, int? Season)
{
    /// <summary>
    /// Checks the fields. Returns the errors per field, or the valid values with the host loaded.
    /// The host must be a member who has entered a name, so the UI can always show a full name.
    /// </summary>
    public async Task<(Dictionary<string, string[]>? Errors, ValidEveningRequest? Valid)> ValidateAsync(
        MemberRepository members, CancellationToken cancellationToken)
    {
        var errors = new Dictionary<string, string[]>();

        if (Date is null)
        {
            errors["date"] = [ValidationCodes.Required];
        }

        Member? host = null;
        if (HostMemberId is null)
        {
            errors["hostMemberId"] = [ValidationCodes.Required];
        }
        else
        {
            host = await members.GetByIdAsync(HostMemberId.Value, cancellationToken);
            if (host?.Name is null)
            {
                errors["hostMemberId"] = [ValidationCodes.NotFound];
            }
        }

        var theme = string.IsNullOrWhiteSpace(Theme) ? null : Theme.Trim();
        if (theme?.Length > Evening.ThemeMaxLength)
        {
            errors["theme"] = [ValidationCodes.MaxLength];
        }

        if (Season is null)
        {
            errors["season"] = [ValidationCodes.Required];
        }
        else if (Season < 1)
        {
            errors["season"] = [ValidationCodes.Min];
        }

        return errors.Count > 0 ? (errors, null) : (null, new ValidEveningRequest(Date!.Value, host!, theme, Season!.Value));
    }
}

public sealed record ValidEveningRequest(DateOnly Date, Member Host, string? Theme, int Season);

public static class ThemeErrors
{
    /// <summary>The theme is secret and the member is not the host.</summary>
    public static ValidationProblem NotAllowed() =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["theme"] = [ValidationCodes.NotAllowed] });
}
