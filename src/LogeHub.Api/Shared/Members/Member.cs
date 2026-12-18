namespace LogeHub.Api.Shared.Members;

public sealed class Member
{
    public const int NameMaxLength = 100;

    /// <summary>The Supabase user id (<c>sub</c> in the access token).</summary>
    public Guid Id { get; init; }

    /// <summary>Full name. Null until the member enters it on first sign-in.</summary>
    public string? Name { get; set; }

    public required string Email { get; init; }

    public DateTimeOffset CreatedAt { get; init; }
}
