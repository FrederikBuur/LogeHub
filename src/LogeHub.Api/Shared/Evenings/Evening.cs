using LogeHub.Api.Shared.Members;

namespace LogeHub.Api.Shared.Evenings;

public sealed class Evening
{
    public const int ThemeMaxLength = 100;

    public Guid Id { get; init; }

    /// <summary>The evening's date. Unique: two evenings cannot fall on the same date.</summary>
    public DateOnly Date { get; set; }

    public Guid HostMemberId { get; set; }

    public Member Host { get; set; } = null!;

    public required string Theme { get; set; }

    /// <summary>Each member hosts one evening per season. See docs/features/host-rotation.md.</summary>
    public int Season { get; set; }

    public Guid CreatedByMemberId { get; init; }

    public DateTimeOffset CreatedAt { get; init; }

    public DateTimeOffset UpdatedAt { get; set; }
}
