using LogeHub.Api.Shared.Auth;

namespace LogeHub.Api.Features.GamePlays;

public static class GamePlaysEndpoints
{
    public static IEndpointRouteBuilder MapGamePlaysEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/game-plays").RequireMember().RequireName();

        group.MapPost("/{game}", CountGamePlay.Handle);

        return app;
    }
}
