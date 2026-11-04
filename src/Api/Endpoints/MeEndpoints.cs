using LogeHub.Api.Http;
using LogeHub.Application.Members;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Endpoints;

public static class MeEndpoints
{
    public static IEndpointRouteBuilder MapMeEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/me").WithTags("Me");

        group.MapGet(string.Empty, GetMe).WithName("GetMe");
        group.MapPut(string.Empty, UpsertMe).WithName("UpsertMe");

        return app;
    }

    private static async Task<Results<Ok<MemberResponse>, ProblemHttpResult>> GetMe(
        IMemberService members,
        CancellationToken cancellationToken)
    {
        var result = await members.GetMeAsync(cancellationToken);
        return result.IsSuccess ? TypedResults.Ok(result.Value) : result.Error!.ToProblem();
    }

    private static async Task<Results<Ok<MemberResponse>, ProblemHttpResult>> UpsertMe(
        UpdateMeRequest request,
        IMemberService members,
        CancellationToken cancellationToken)
    {
        var result = await members.UpsertMeAsync(request, cancellationToken);
        return result.IsSuccess ? TypedResults.Ok(result.Value) : result.Error!.ToProblem();
    }
}
