using LogeHub.Application.Abstractions;
using LogeHub.Domain.Members;

namespace LogeHub.Application.Members;

/// <summary>All members, sorted by display name, read-only.</summary>
public sealed class MembersByNameSpec : Specification<Member>
{
    public MembersByNameSpec()
    {
        OrderByAscending(m => m.DisplayName);
        ReadOnly();
    }
}
