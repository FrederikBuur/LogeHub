using LogeHub.Api.Shared.Members;

namespace LogeHub.Api.Shared.Auth;

/// <summary>
/// The signed-in member for the current request. Set by <see cref="RequireMemberFilter"/>.
/// </summary>
public sealed class CurrentMember
{
    private Member? _member;

    public Member Member
    {
        get => _member ?? throw new InvalidOperationException("No current member. Is the endpoint missing RequireMember()?");
        set => _member = value;
    }
}
