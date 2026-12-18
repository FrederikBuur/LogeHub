using LogeHub.Api.Shared.Auth;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Me;

public static class GetMe
{
    public static Ok<MeResponse> Handle(CurrentMember currentMember)
    {
        var member = currentMember.Member;
        return TypedResults.Ok(new MeResponse(member.Id, member.Name, member.Email));
    }
}
