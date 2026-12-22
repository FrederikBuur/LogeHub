using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Members;
using LogeHub.Api.Shared.Time;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Rotation;

public static class RotationEndpoints
{
    public static IEndpointRouteBuilder MapRotationEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/rotation").RequireMember().RequireName();

        group.MapGet("/", GetRotation.Handle);

        return app;
    }
}

public static class RotationStatus
{
    public const string Held = "held";
    public const string Planned = "planned";
    public const string NotHeld = "not_held";
}

public sealed record RotationMember(Guid Id, string Name, string Status);

/// <param name="Season">The current season: the highest season on any evening, or 1.</param>
/// <param name="NextEveningSeason">The default season for a new evening: the next one once everyone has an evening in the current one.</param>
public sealed record RotationResponse(int Season, int NextEveningSeason, IReadOnlyList<RotationMember> Members);

/// <summary>Who has hosted, who has an evening planned and who is missing in the current season. See docs/features/host-rotation.md.</summary>
public static class GetRotation
{
    public static async Task<Ok<RotationResponse>> Handle(
        MemberRepository members, EveningRepository evenings, TimeProvider timeProvider, CancellationToken cancellationToken)
    {
        var named = await members.GetNamedAsync(cancellationToken);
        var all = await evenings.GetAllAsync(cancellationToken);
        var today = DanishTime.Today(timeProvider);

        // Events have no season, so they never count here.
        var season = all.Max(e => e.Season) ?? 1;
        var inSeason = all.Where(e => e.Season == season).ToList();

        var rotation = named
            .Select(member =>
            {
                var hosted = inSeason.Where(e => e.HostMemberId == member.Id).ToList();
                var status = hosted.Any(e => e.Date < today) ? RotationStatus.Held
                    : hosted.Count > 0 ? RotationStatus.Planned
                    : RotationStatus.NotHeld;
                return new RotationMember(member.Id, member.Name!, status);
            })
            .ToList();

        var everyoneHasAnEvening = rotation.Count > 0 && rotation.All(m => m.Status != RotationStatus.NotHeld);
        return TypedResults.Ok(new RotationResponse(season, everyoneHasAnEvening ? season + 1 : season, rotation));
    }
}
