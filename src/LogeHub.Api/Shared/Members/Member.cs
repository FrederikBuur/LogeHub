namespace LogeHub.Api.Shared.Members;

public sealed class Member
{
    public const int NameMaxLength = 100;

    /// <summary>
    /// The member's own id, which evenings refer to. Set to the Supabase user id when the member is created,
    /// and kept when the member is re-linked to a new Supabase user (see <see cref="UserId"/>).
    /// </summary>
    public Guid Id { get; init; }

    /// <summary>
    /// The Supabase user id (<c>sub</c> in the access token). Changes if the member's Supabase user is
    /// deleted and the same email is invited again.
    /// </summary>
    public Guid UserId { get; set; }

    /// <summary>The name shown in the app, which may be a nickname. Null until the member enters it on first sign-in.</summary>
    public string? Name { get; set; }

    /// <summary>From the token. Unique, so a re-invited email finds its existing member.</summary>
    public required string Email { get; init; }

    public DateTimeOffset CreatedAt { get; init; }
}
