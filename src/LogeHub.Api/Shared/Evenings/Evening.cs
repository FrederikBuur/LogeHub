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

    /// <summary>Optional. Secret until the day after the evening, see <see cref="IsThemeVisibleTo"/>.</summary>
    public string? Theme { get; set; }

    /// <summary>Each member hosts one evening per season. See docs/features/host-rotation.md.</summary>
    public int Season { get; set; }

    public Guid CreatedByMemberId { get; init; }

    public DateTimeOffset CreatedAt { get; init; }

    public DateTimeOffset UpdatedAt { get; set; }

    public bool IsThemeVisibleTo(Guid memberId, DateOnly today) => IsThemeVisible(HostMemberId, Date, memberId, today);

    /// <summary>
    /// The host keeps the theme secret until the evening has been held: only the host sees it before
    /// the day after the evening (Danish time), and then everyone does. See docs/features/evenings.md.
    /// </summary>
    public static bool IsThemeVisible(Guid hostMemberId, DateOnly date, Guid memberId, DateOnly today) =>
        hostMemberId == memberId || date < today;
}
