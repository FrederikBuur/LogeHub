using LogeHub.Api.Shared.Members;

namespace LogeHub.Api.Shared.Jokes;

/// <summary>A joke said during an evening or an event. See docs/features/jokes.md.</summary>
public sealed class Joke
{
    public const int TextMaxLength = 500;

    public Guid Id { get; init; }

    /// <summary>The evening or event it was said at.</summary>
    public Guid EveningId { get; set; }

    /// <summary>Plain text; line breaks are kept.</summary>
    public string Text { get; set; } = null!;

    /// <summary>Optional.</summary>
    public Guid? SaidByMemberId { get; set; }

    public Member? SaidBy { get; set; }

    public Guid CreatedByMemberId { get; init; }

    public DateTimeOffset CreatedAt { get; init; }

    public DateTimeOffset UpdatedAt { get; set; }
}
