using LogeHub.Application.Abstractions;
using LogeHub.Application.Common;
using LogeHub.Domain.Common;
using LogeHub.Domain.Members;

namespace LogeHub.Application.Members;

public sealed class MemberService(
    IRepository<Member> members,
    IUnitOfWork unitOfWork,
    ICurrentUser currentUser) : IMemberService
{
    public async Task<Result<MemberResponse>> GetMeAsync(CancellationToken cancellationToken)
    {
        var member = await members.GetByIdAsync(currentUser.Id, cancellationToken);
        return member is null ? MemberErrors.NotRegistered : MemberResponse.From(member);
    }

    public async Task<Result<MemberResponse>> UpsertMeAsync(UpdateMeRequest request, CancellationToken cancellationToken)
    {
        var validation = RequestValidator.Validate(request);
        if (validation.IsFailure)
        {
            return validation.Error!;
        }

        if (string.IsNullOrWhiteSpace(currentUser.Email))
        {
            return MemberErrors.MissingEmail;
        }

        var email = EmailAddress.Create(currentUser.Email);
        if (email.IsFailure)
        {
            return email.Error!;
        }

        DisplayName? displayName = null;
        if (request.DisplayName is not null)
        {
            var created = DisplayName.Create(request.DisplayName);
            if (created.IsFailure)
            {
                return created.Error!;
            }

            displayName = created.Value;
        }

        var member = await members.GetByIdAsync(currentUser.Id, cancellationToken);
        if (member is null)
        {
            var registered = Member.Register(currentUser.Id, email.Value, displayName);
            if (registered.IsFailure)
            {
                return registered.Error!;
            }

            member = registered.Value;
            members.Add(member);
        }
        else
        {
            member.SyncEmail(email.Value);
            if (displayName is not null)
            {
                member.Rename(displayName);
            }
        }

        var saved = await unitOfWork.SaveChangesAsync(cancellationToken);
        return saved.IsFailure ? saved.Error! : MemberResponse.From(member);
    }

    public async Task<IReadOnlyList<MemberResponse>> ListAsync(CancellationToken cancellationToken)
    {
        var all = await members.ListAsync(new MembersByNameSpec(), cancellationToken);
        return [.. all.Select(MemberResponse.From)];
    }

    public Task<bool> IsRegisteredAsync(CancellationToken cancellationToken) =>
        members.ExistsAsync(currentUser.Id, cancellationToken);
}
