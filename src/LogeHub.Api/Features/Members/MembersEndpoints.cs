using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Members;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Members;

public static class MembersEndpoints
{
    public static IEndpointRouteBuilder MapMembersEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/members").RequireMember().RequireName();

        group.MapGet("/", GetMembers.Handle);

        return app;
    }
}

public sealed record MemberResponse(Guid Id, string Name);

/// <summary>The members who have entered a name, e.g. for choosing an evening's host.</summary>
public static class GetMembers
{
    public static async Task<Ok<IReadOnlyList<MemberResponse>>> Handle(MemberRepository members, CancellationToken cancellationToken)
    {
        var named = await members.GetNamedAsync(cancellationToken);
        return TypedResults.Ok<IReadOnlyList<MemberResponse>>(named.Select(m => new MemberResponse(m.Id, m.Name!)).ToList());
    }
}
