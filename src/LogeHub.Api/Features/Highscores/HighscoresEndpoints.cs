using LogeHub.Api.Features.Members;
using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Highscores;

namespace LogeHub.Api.Features.Highscores;

public static class HighscoresEndpoints
{
    public static IEndpointRouteBuilder MapHighscoresEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/highscores").RequireMember().RequireName();

        group.MapGet("/{game}", GetHighscores.Handle);
        group.MapPut("/{game}", SetHighscore.Handle);

        return app;
    }
}

/// <summary>A member's record in a game.</summary>
public sealed record HighscoreResponse(MemberResponse Member, int Score, DateTimeOffset AchievedAt)
{
    public static IReadOnlyList<HighscoreResponse> ForAll(IEnumerable<Highscore> highscores) =>
        highscores.Select(h => new HighscoreResponse(new MemberResponse(h.MemberId, h.Member.Name!), h.Score, h.AchievedAt)).ToList();
}
