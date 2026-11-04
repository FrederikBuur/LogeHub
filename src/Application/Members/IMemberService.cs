using LogeHub.Domain.Common;

namespace LogeHub.Application.Members;

public interface IMemberService
{
    /// <summary>Returns the calling member, or <see cref="MemberErrors.NotRegistered"/>.</summary>
    Task<Result<MemberResponse>> GetMeAsync(CancellationToken cancellationToken);

    /// <summary>Registers the caller on first login, or updates their email and display name.</summary>
    Task<Result<MemberResponse>> UpsertMeAsync(UpdateMeRequest request, CancellationToken cancellationToken);

    Task<IReadOnlyList<MemberResponse>> ListAsync(CancellationToken cancellationToken);

    Task<bool> IsRegisteredAsync(CancellationToken cancellationToken);
}
