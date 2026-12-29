using LogeHub.Api.Shared.Highscores;

namespace LogeHub.Api.Shared.GamePlays;

/// <summary>How many times a member has played a game. No row means never. See docs/features/game-plays.md.</summary>
public sealed class GamePlayCount
{
    public const int GameMaxLength = 30;

    /// <summary>One of <see cref="PlayableGames"/>.</summary>
    public required string Game { get; init; }

    public Guid MemberId { get; init; }

    public int Count { get; init; }
}

/// <summary>The games that can be played on the site: the ones with highscores, and Meyer.</summary>
public static class PlayableGames
{
    /// <summary>"Psyko Majer". One play is one round.</summary>
    public const string Meyer = "meyer";

    public static bool Exists(string game) => game is Meyer || HighscoreGames.Exists(game);
}
