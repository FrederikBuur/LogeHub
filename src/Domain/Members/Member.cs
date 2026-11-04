using LogeHub.Domain.Common;

namespace LogeHub.Domain.Members;

/// <summary>
/// A member of the lodge. The member's <see cref="Entity.Id"/> is the Supabase Auth user id
/// (the JWT <c>sub</c> claim), so a token maps to a member without a lookup table.
/// </summary>
public sealed class Member : AggregateRoot
{
    private Member(Guid id, EmailAddress email, DisplayName displayName)
        : base(id)
    {
        Email = email;
        DisplayName = displayName;
    }

    /// <summary>Required by EF Core.</summary>
    private Member()
    {
        Email = null!;
        DisplayName = null!;
    }

    public EmailAddress Email { get; private set; }

    public DisplayName DisplayName { get; private set; }

    /// <summary>Registers a member on their first login. The display name defaults to the email's local part.</summary>
    public static Result<Member> Register(Guid authUserId, EmailAddress email, DisplayName? displayName = null)
    {
        ArgumentNullException.ThrowIfNull(email);

        if (authUserId == Guid.Empty)
        {
            return Error.Validation("Member.Id.Empty", "The auth user id must not be empty.");
        }

        if (displayName is null)
        {
            var defaultName = DisplayName.Create(email.LocalPart);
            if (defaultName.IsFailure)
            {
                return defaultName.Error!;
            }

            displayName = defaultName.Value;
        }

        return new Member(authUserId, email, displayName);
    }

    public void Rename(DisplayName displayName)
    {
        ArgumentNullException.ThrowIfNull(displayName);
        DisplayName = displayName;
    }

    /// <summary>Keeps the stored email in sync with Supabase, which owns email changes.</summary>
    public void SyncEmail(EmailAddress email)
    {
        ArgumentNullException.ThrowIfNull(email);
        Email = email;
    }
}
