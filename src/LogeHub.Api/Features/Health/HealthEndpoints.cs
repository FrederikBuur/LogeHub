using LogeHub.Api.Shared.Data;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Health;

/// <summary>
/// Anonymous health check. Returns 200 when the database answers, otherwise 503.
/// Called daily by the keep-alive workflow, so the free Supabase project is not paused.
/// </summary>
public static class HealthEndpoints
{
    public static IEndpointRouteBuilder MapHealthEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/health", Handle).AllowAnonymous();
        return app;
    }

    private static async Task<Results<Ok, StatusCodeHttpResult>> Handle(AppDbContext db, CancellationToken cancellationToken) =>
        await db.Database.CanConnectAsync(cancellationToken)
            ? TypedResults.Ok()
            : TypedResults.StatusCode(StatusCodes.Status503ServiceUnavailable);
}
