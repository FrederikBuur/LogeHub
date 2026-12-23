using LogeHub.Api.Shared.Members;

namespace LogeHub.Api.Shared.Highscores;

/// <summary>A member's best score in a game. No row means no record. See docs/features/side-runner.md.</summary>
public sealed class Highscore
{
    public const int GameMaxLength = 30;
    public const int ScoreMax = 1_000_000;

    /// <summary>One of <see cref="HighscoreGames"/>.</summary>
    public required string Game { get; init; }

    public Guid MemberId { get; init; }

    public Member Member { get; init; } = null!;

    public int Score { get; init; }

    public DateTimeOffset AchievedAt { get; init; }
}

/// <summary>The games that have highscores.</summary>
public static class HighscoreGames
{
    /// <summary>"Hjem fra Logen". The score is the distance in metres.</summary>
    public const string Runner = "runner";

    /// <summary>"Agent på krogen". The score is the distance in metres.</summary>
    public const string Hook = "hook";

    public static bool Exists(string game) => game is Runner or Hook;
}
