using LogeHub.Api.Shared.Members;

namespace LogeHub.Api.Shared.Games;

/// <summary>A game the lodge plays, with its rules. See docs/features/game-rules.md.</summary>
public sealed class Game
{
    public const int NameMaxLength = 60;
    public const int PlayersMaxLength = 30;
    public const int RulesMaxLength = 10_000;

    public Guid Id { get; init; }

    /// <summary>Unique, ignoring case.</summary>
    public string Name { get; set; } = null!;

    /// <summary>Optional free text, e.g. "2-6".</summary>
    public string? Players { get; set; }

    /// <summary>Plain text; line breaks are kept.</summary>
    public string Rules { get; set; } = null!;

    public Guid CreatedByMemberId { get; init; }

    public DateTimeOffset CreatedAt { get; init; }

    public Guid UpdatedByMemberId { get; set; }

    public Member UpdatedBy { get; set; } = null!;

    public DateTimeOffset UpdatedAt { get; set; }
}
