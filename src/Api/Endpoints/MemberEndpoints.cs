using LogeHub.Api.Http;
using LogeHub.Application.Members;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Endpoints;

public static class MemberEndpoints
{
    public static IEndpointRouteBuilder MapMemberEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/members")
            .WithTags("Members")
            .AddEndpointFilter<RequireMemberFilter>()
            .ProducesProblem(StatusCodes.Status403Forbidden);

        group.MapGet(string.Empty, ListMembers).WithName("ListMembers");

        return app;
    }

    private static async Task<Ok<IReadOnlyList<MemberResponse>>> ListMembers(
        IMemberService members,
        CancellationToken cancellationToken) =>
        TypedResults.Ok(await members.ListAsync(cancellationToken));
}
