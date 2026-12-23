using LogeHub.Api.Shared.Auth;

namespace LogeHub.Api.Features.Rsvps;

public static class RsvpsEndpoints
{
    public static IEndpointRouteBuilder MapRsvpsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/rsvps").RequireMember().RequireName();

        group.MapGet("/", GetRsvps.Handle);
        group.MapPut("/{eveningId:guid}", SetRsvp.Handle);

        return app;
    }
}
