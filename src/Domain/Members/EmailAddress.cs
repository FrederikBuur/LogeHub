using LogeHub.Domain.Common;

namespace LogeHub.Domain.Members;

/// <summary>A member's email address, stored in lower case. Only a basic shape check: Supabase owns verification.</summary>
public sealed record EmailAddress
{
    public const int MaxLength = 254;

    private EmailAddress(string value)
    {
        Value = value;
    }

    public string Value { get; }

    /// <summary>The part before the @, used as the default display name.</summary>
    public string LocalPart => Value[..Value.IndexOf('@', StringComparison.Ordinal)];

    public static Result<EmailAddress> Create(string? value)
    {
        var normalized = value?.Trim().ToLowerInvariant();

        if (string.IsNullOrEmpty(normalized))
        {
            return Error.Validation("Member.Email.Empty", "Email must not be empty.");
        }

        if (normalized.Length > MaxLength)
        {
            return Error.Validation("Member.Email.TooLong", $"Email must be at most {MaxLength} characters.");
        }

        var at = normalized.IndexOf('@', StringComparison.Ordinal);
        if (at <= 0 || at != normalized.LastIndexOf('@') || at == normalized.Length - 1)
        {
            return Error.Validation("Member.Email.Invalid", "Email is not a valid address.");
        }

        return new EmailAddress(normalized);
    }

    public override string ToString() => Value;
}
