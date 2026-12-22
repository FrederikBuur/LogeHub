using System.Net;
using System.Net.Http.Json;
using LogeHub.Api.Features.Evenings;
using LogeHub.Api.Features.Rotation;

namespace LogeHub.Api.Tests.Features.Rotation;

/// <summary>
/// The rotation depends on every evening and every member in the database, which all tests share.
/// These tests run on their own, after the parallel ones, and each one starts a new season.
/// </summary>
[CollectionDefinition(DisableParallelization = true)]
public sealed class RotationCollection;

[Collection(typeof(RotationCollection))]
public sealed class RotationEndpointsTests(ApiFactory api)
{
    private static int _nextSeason = 1000;
    private static int _nextDay;

    private readonly CancellationToken _ct = TestContext.Current.CancellationToken;

    private static DateOnly FutureDate() => new DateOnly(2200, 1, 1).AddDays(Interlocked.Increment(ref _nextDay));

    private static DateOnly PastDate() => new DateOnly(1900, 1, 1).AddDays(Interlocked.Increment(ref _nextDay));

    private static DateOnly Today() =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(DateTimeOffset.UtcNow, TimeZoneInfo.FindSystemTimeZoneById("Europe/Copenhagen")).DateTime);

    [Fact]
    public async Task Get_ReturnsHeldPlannedAndNotHeldInCurrentSeason()
    {
        var season = ++_nextSeason;
        var (heldId, client) = await api.CreateMemberAsync("Held Holder", _ct);
        var (plannedId, _) = await api.CreateMemberAsync("Planned Planner", _ct);
        var (todayId, _) = await api.CreateMemberAsync("Today Host", _ct);
        var (missingId, _) = await api.CreateMemberAsync("Missing Member", _ct);
        var (bothId, _) = await api.CreateMemberAsync("Both Twice", _ct);
        var (previousSeasonId, _) = await api.CreateMemberAsync("Previous Season", _ct);

        await CreateAsync(client, PastDate(), previousSeasonId, season - 1);
        await CreateAsync(client, PastDate(), heldId, season);
        await CreateAsync(client, FutureDate(), plannedId, season);
        var tonight = await CreateAsync(client, Today(), todayId, season);
        await CreateAsync(client, PastDate(), bothId, season);
        await CreateAsync(client, FutureDate(), bothId, season);

        try
        {
            var rotation = await client.GetFromJsonAsync<RotationResponse>("/api/rotation", _ct);

            Assert.Equal(season, rotation!.Season);
            Assert.Equal(season, rotation.NextEveningSeason);
            Assert.Equal("held", StatusOf(rotation, heldId));
            Assert.Equal("planned", StatusOf(rotation, plannedId));
            Assert.Equal("planned", StatusOf(rotation, todayId));
            Assert.Equal("not_held", StatusOf(rotation, missingId));
            Assert.Equal("held", StatusOf(rotation, bothId));
            Assert.Equal("not_held", StatusOf(rotation, previousSeasonId));
        }
        finally
        {
            // Free today's date for other tests. Deleting is allowed on the evening's own date.
            await client.DeleteAsync($"/api/evenings/{tonight.Id}", _ct);
        }
    }

    [Fact]
    public async Task Get_EveryoneHasAnEvening_NextEveningGoesInNextSeason()
    {
        var season = ++_nextSeason;
        var (_, client) = await api.CreateMemberAsync("Last Host", _ct);
        var before = await client.GetFromJsonAsync<RotationResponse>("/api/rotation", _ct);

        foreach (var member in before!.Members)
        {
            await CreateAsync(client, FutureDate(), member.Id, season);
        }

        var rotation = await client.GetFromJsonAsync<RotationResponse>("/api/rotation", _ct);

        Assert.Equal(season, rotation!.Season);
        Assert.Equal(season + 1, rotation.NextEveningSeason);
        Assert.All(rotation.Members, m => Assert.Equal("planned", m.Status));
    }

    [Fact]
    public async Task Get_IgnoresEvents()
    {
        var season = ++_nextSeason;
        var (hostId, client) = await api.CreateMemberAsync("Only Host", _ct);
        var (creatorId, creator) = await api.CreateMemberAsync("Event Creator", _ct);
        await CreateAsync(client, PastDate(), hostId, season);
        var response = await creator.PostAsJsonAsync("/api/evenings", new { type = "event", date = FutureDate(), name = "Julefrokost" }, _ct);
        response.EnsureSuccessStatusCode();

        var rotation = await client.GetFromJsonAsync<RotationResponse>("/api/rotation", _ct);

        Assert.Equal(season, rotation!.Season);
        Assert.Equal("held", StatusOf(rotation, hostId));
        Assert.Equal("not_held", StatusOf(rotation, creatorId));
    }

    [Fact]
    public async Task Get_NoToken_Returns401()
    {
        var response = await api.CreateClient().GetAsync("/api/rotation", _ct);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Get_UserWhoWasNotInvited_Returns403()
    {
        var id = Guid.NewGuid();
        await api.AddSupabaseUserAsync(id, invited: false);

        var response = await api.CreateClient().WithToken(TestTokens.For(id)).GetAsync("/api/rotation", _ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Get_MemberWithoutName_Returns403()
    {
        var (_, client) = await api.CreateMemberAsync(null, _ct);

        var response = await client.GetAsync("/api/rotation", _ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    private static string StatusOf(RotationResponse rotation, Guid memberId) =>
        Assert.Single(rotation.Members, m => m.Id == memberId).Status;

    private async Task<EveningResponse> CreateAsync(HttpClient client, DateOnly date, Guid hostId, int season)
    {
        var response = await client.PostAsJsonAsync("/api/evenings", new { date, hostMemberId = hostId, season }, _ct);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<EveningResponse>(_ct))!;
    }
}
