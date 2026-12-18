using LogeHub.Api.Shared.Auth;

namespace LogeHub.Api.Features.Me;

public static class MeEndpoints
{
    public static IEndpointRouteBuilder MapMeEndpoints(this IEndpointRouteBuilder app)
    {
        // No RequireName() here: /api/me is where a new member reads and sets their name.
        var group = app.MapGroup("/api/me").RequireMember();

        group.MapGet("/", GetMe.Handle);
        group.MapPut("/", SetName.Handle);

        return app;
    }
}

public sealed record MeResponse(Guid Id, string? Name, string Email);
