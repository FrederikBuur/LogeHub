using LogeHub.Domain.Members;

namespace LogeHub.Application.Members;

public sealed record MemberResponse(Guid Id, string DisplayName, string Email)
{
    internal static MemberResponse From(Member member) =>
        new(member.Id, member.DisplayName.Value, member.Email.Value);
}
