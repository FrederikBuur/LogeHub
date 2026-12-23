namespace LogeHub.Api.Shared.Rsvps;

/// <summary>A member's answer to whether they are coming to an evening or event. No row means no answer. See docs/features/rsvp.md.</summary>
public sealed class Rsvp
{
    public Guid EveningId { get; init; }

    public Guid MemberId { get; init; }

    public bool Coming { get; init; }

    public DateTimeOffset UpdatedAt { get; init; }
}
