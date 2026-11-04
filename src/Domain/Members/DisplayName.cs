using LogeHub.Domain.Common;

namespace LogeHub.Domain.Members;

/// <summary>The name shown for a member in the UI. Trimmed, 1 to 50 characters.</summary>
public sealed record DisplayName
{
    public const int MaxLength = 50;

    private DisplayName(string value)
    {
        Value = value;
    }

    public string Value { get; }

    public static Result<DisplayName> Create(string? value)
    {
        var trimmed = value?.Trim();

        if (string.IsNullOrEmpty(trimmed))
        {
            return Error.Validation("Member.DisplayName.Empty", "Display name must not be empty.");
        }

        if (trimmed.Length > MaxLength)
        {
            return Error.Validation(
                "Member.DisplayName.TooLong",
                $"Display name must be at most {MaxLength} characters.");
        }

        return new DisplayName(trimmed);
    }

    public override string ToString() => Value;
}
