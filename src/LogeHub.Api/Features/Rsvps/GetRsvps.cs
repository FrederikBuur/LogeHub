using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Members;
using LogeHub.Api.Shared.Rsvps;
using LogeHub.Api.Shared.Time;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Rsvps;

public static class RsvpStatus
{
    /// <summary>Hosts the evening, and so is coming without answering.</summary>
    public const string Host = "host";
    public const string Coming = "coming";
    public const string NotComing = "not_coming";
    public const string NoAnswer = "no_answer";
}

public sealed record RsvpMember(Guid Id, string Name, string Status);

public sealed record EveningRsvpsResponse(Guid EveningId, IReadOnlyList<RsvpMember> Members);

/// <summary>
/// Every member's status for each evening and event from today onwards, and for the past ones that someone answered, ordered by date.
/// See docs/features/rsvp.md.
/// </summary>
public static class GetRsvps
{
    public static async Task<Ok<IReadOnlyList<EveningRsvpsResponse>>> Handle(
        MemberRepository members,
        EveningRepository evenings,
        RsvpRepository rsvps,
        TimeProvider timeProvider,
        CancellationToken cancellationToken)
    {
        var today = DanishTime.Today(timeProvider);
        var named = await members.GetNamedAsync(cancellationToken);
        var answers = (await rsvps.GetAllAsync(cancellationToken)).ToDictionary(r => (r.EveningId, r.MemberId), r => r.Coming);
        var answered = answers.Keys.Select(key => key.EveningId).ToHashSet();
        var shown = (await evenings.GetAllAsync(cancellationToken)).Where(e => e.Date >= today || answered.Contains(e.Id));

        return TypedResults.Ok<IReadOnlyList<EveningRsvpsResponse>>(shown
            .Select(evening => new EveningRsvpsResponse(
                evening.Id,
                named.Select(member => new RsvpMember(member.Id, member.Name!, StatusOf(member, evening))).ToList()))
            .ToList());

        string StatusOf(Member member, Evening evening) =>
            evening.HostMemberId == member.Id ? RsvpStatus.Host
            : !answers.TryGetValue((evening.Id, member.Id), out var coming) ? RsvpStatus.NoAnswer
            : coming ? RsvpStatus.Coming
            : RsvpStatus.NotComing;
    }
}
