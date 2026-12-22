using LogeHub.Api.Features.Members;
using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Http;
using LogeHub.Api.Shared.Jokes;
using LogeHub.Api.Shared.Members;

namespace LogeHub.Api.Features.Jokes;

public static class JokesEndpoints
{
    public static IEndpointRouteBuilder MapJokesEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/jokes").RequireMember().RequireName();

        group.MapGet("/", GetJokes.Handle);
        group.MapPost("/", CreateJoke.Handle);
        group.MapPut("/{id:guid}", UpdateJoke.Handle);
        group.MapDelete("/{id:guid}", DeleteJoke.Handle);

        return app;
    }
}

/// <param name="EveningId">The evening or event. Its theme is left out, since it can be secret.</param>
/// <param name="SaidBy">Null when nobody was chosen.</param>
public sealed record JokeResponse(Guid Id, Guid EveningId, string Text, MemberResponse? SaidBy)
{
    public static JokeResponse For(Joke joke) =>
        new(joke.Id, joke.EveningId, joke.Text, joke.SaidBy is null ? null : new MemberResponse(joke.SaidBy.Id, joke.SaidBy.Name!));
}

/// <summary>The body of create and update.</summary>
public sealed record JokeRequest(Guid? EveningId, string? Text, Guid? SaidByMemberId)
{
    /// <summary>
    /// Checks the fields. Returns the errors per field, or the valid values.
    /// The evening or event must be today or earlier: nothing has been said at one that has not been held.
    /// </summary>
    public async Task<(Dictionary<string, string[]>? Errors, ValidJokeRequest? Valid)> ValidateAsync(
        EveningRepository evenings, MemberRepository members, DateOnly today, CancellationToken cancellationToken)
    {
        var errors = new Dictionary<string, string[]>();

        var text = Text?.Trim();
        if (string.IsNullOrEmpty(text))
        {
            errors["text"] = [ValidationCodes.Required];
        }
        else if (text.Length > Joke.TextMaxLength)
        {
            errors["text"] = [ValidationCodes.MaxLength];
        }

        if (EveningId is null)
        {
            errors["eveningId"] = [ValidationCodes.Required];
        }
        else
        {
            var evening = await evenings.GetByIdAsync(EveningId.Value, cancellationToken);
            if (evening is null)
            {
                errors["eveningId"] = [ValidationCodes.NotFound];
            }
            else if (evening.Date > today)
            {
                errors["eveningId"] = [ValidationCodes.InFuture];
            }
        }

        Member? saidBy = null;
        if (SaidByMemberId is not null)
        {
            saidBy = await members.GetByIdAsync(SaidByMemberId.Value, cancellationToken);
            if (saidBy?.Name is null)
            {
                errors["saidByMemberId"] = [ValidationCodes.NotFound];
            }
        }

        return errors.Count > 0 ? (errors, null) : (null, new ValidJokeRequest(EveningId!.Value, text!, saidBy));
    }
}

public sealed record ValidJokeRequest(Guid EveningId, string Text, Member? SaidBy);
