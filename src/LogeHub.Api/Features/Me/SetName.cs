using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Http;
using LogeHub.Api.Shared.Members;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Me;

/// <summary>Sets the member's full name. Only allowed once, while the name is still empty.</summary>
public static class SetName
{
    public sealed record Request(string? Name);

    public static async Task<Results<Ok<MeResponse>, ValidationProblem, ProblemHttpResult>> Handle(
        Request request,
        CurrentMember currentMember,
        MemberRepository members,
        CancellationToken cancellationToken)
    {
        var name = request.Name?.Trim();
        var error = name switch
        {
            null or "" => ValidationCodes.Required,
            { Length: > Member.NameMaxLength } => ValidationCodes.MaxLength,
            _ => null,
        };
        if (error is not null)
        {
            return TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["name"] = [error] });
        }

        var member = currentMember.Member;
        if (member.Name is not null)
        {
            return ErrorCodes.Problem(StatusCodes.Status409Conflict, ErrorCodes.NameAlreadySet);
        }

        await members.SetNameAsync(member, name!, cancellationToken);
        return TypedResults.Ok(new MeResponse(member.Id, member.Name, member.Email));
    }
}
