using LogeHub.Api.Shared.Members;

namespace LogeHub.Api.Shared.Evenings;

/// <summary>The values of <see cref="Evening.Type"/>, in the database and the API.</summary>
public static class EveningTypes
{
    /// <summary>A lodge evening in a season, with a host and a theme.</summary>
    public const string Evening = "evening";

    /// <summary>Something the lodge does outside the seasons, e.g. a Christmas dinner, with a name and a place.</summary>
    public const string Event = "event";
}

/// <summary>
/// Something the lodge does on a date: an evening or an event, see <see cref="EveningTypes"/> and docs/features/events.md.
/// A check constraint keeps each type to its own fields.
/// </summary>
public sealed class Evening
{
    public const int ThemeMaxLength = 100;
    public const int NameMaxLength = 100;
    public const int PlaceMaxLength = 100;

    public Guid Id { get; init; }

    /// <summary>Chosen on creation and never changed.</summary>
    public required string Type { get; init; }

    /// <summary>The date. Unique: two evenings or events cannot fall on the same date.</summary>
    public DateOnly Date { get; set; }

    /// <summary>Events only, and required for them.</summary>
    public string? Name { get; set; }

    /// <summary>Events only. Optional, e.g. the restaurant.</summary>
    public string? Place { get; set; }

    /// <summary>Evenings only, and required for them.</summary>
    public Guid? HostMemberId { get; set; }

    public Member? Host { get; set; }

    /// <summary>Evenings only. Optional. Secret until the day after the evening, see <see cref="IsThemeVisibleTo"/>.</summary>
    public string? Theme { get; set; }

    /// <summary>Evenings only, and required for them. Each member hosts one evening per season. See docs/features/host-rotation.md.</summary>
    public int? Season { get; set; }

    public Guid CreatedByMemberId { get; init; }

    public DateTimeOffset CreatedAt { get; init; }

    public DateTimeOffset UpdatedAt { get; set; }

    public bool IsThemeVisibleTo(Guid memberId, DateOnly today) =>
        Type == EveningTypes.Event || IsThemeVisible(HostMemberId, Date, memberId, today);

    /// <summary>
    /// The host keeps the theme secret until the evening has been held: only the host sees it before
    /// the day after the evening (Danish time), and then everyone does. See docs/features/evenings.md.
    /// </summary>
    public static bool IsThemeVisible(Guid? hostMemberId, DateOnly date, Guid memberId, DateOnly today) =>
        hostMemberId == memberId || date < today;
}
