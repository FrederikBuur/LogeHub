using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using LogeHub.Api.Features.Evenings;
using LogeHub.Api.Features.Rsvps;
using Npgsql;

namespace LogeHub.Api.Tests.Features.Rsvps;

public sealed class RsvpsEndpointsTests(ApiFactory api)
{
    private static int _nextDay;

    private readonly CancellationToken _ct = TestContext.Current.CancellationToken;

    /// <summary>Dates no other test class uses: all tests share one database, with one evening or event per date.</summary>
    private static DateOnly FutureDate() => new DateOnly(2400, 1, 1).AddDays(Interlocked.Increment(ref _nextDay));

    private static DateOnly PastDate() => new DateOnly(1850, 1, 1).AddDays(Interlocked.Increment(ref _nextDay));

    [Fact]
    public async Task Get_ShowsTheHostTheAnswersAndWhoIsMissing()
    {
        var (hostId, host) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var (yesId, yes) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var (noId, no) = await api.CreateMemberAsync("Frederik Bøye", _ct);
        var (silentId, _) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var (namelessId, _) = await api.CreateMemberAsync(null, _ct);
        var evening = await CreateEveningAsync(host, hostId, FutureDate());

        Assert.Equal(HttpStatusCode.NoContent, (await AnswerAsync(yes, evening.Id, true)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await AnswerAsync(no, evening.Id, false)).StatusCode);

        var members = await MembersAsync(host, evening.Id);
        Assert.Contains(new RsvpMember(hostId, "Frederik Buur", "host"), members);
        Assert.Contains(new RsvpMember(yesId, "Frederik Bæk", "coming"), members);
        Assert.Contains(new RsvpMember(noId, "Frederik Bøye", "not_coming"), members);
        Assert.Contains(new RsvpMember(silentId, "Martin Jensen", "no_answer"), members);
        Assert.DoesNotContain(members, m => m.Id == namelessId);
    }

    [Fact]
    public async Task Get_IsOrderedByDate_AndLeavesOutPastOnesWithoutAnswers()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Larsen", _ct);
        var first = FutureDate();
        var later = await CreateEventAsync(client, FutureDate());
        var sooner = await CreateEventAsync(client, first);
        var past = await CreateEventAsync(client, PastDate());

        var ids = (await GetAllAsync(client)).Select(e => e.EveningId).ToList();

        Assert.True(ids.IndexOf(sooner.Id) >= 0);
        Assert.True(ids.IndexOf(sooner.Id) < ids.IndexOf(later.Id));
        Assert.DoesNotContain(past.Id, ids);
    }

    [Fact]
    public async Task Get_KeepsTheAnswersOfPastOnes()
    {
        var (memberId, client) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var (silentId, _) = await api.CreateMemberAsync("Andreas Kahlke", _ct);
        var past = await CreateEventAsync(client, PastDate());
        // Answers cannot be given to past ones, so this stands in for one given in time.
        await api.ExecuteSqlAsync(
            "INSERT INTO rsvps (evening_id, member_id, coming, updated_at) VALUES (@evening, @member, true, now())",
            new NpgsqlParameter("evening", past.Id),
            new NpgsqlParameter("member", memberId));

        Assert.Equal("coming", await StatusAsync(client, past.Id, memberId));
        Assert.Equal("no_answer", await StatusAsync(client, past.Id, silentId));
    }

    [Fact]
    public async Task Set_AgainOrChanged_KeepsTheLatestAnswer()
    {
        var (memberId, client) = await api.CreateMemberAsync("Andreas Kahlke", _ct);
        var lodgeEvent = await CreateEventAsync(client, FutureDate());

        await AnswerAsync(client, lodgeEvent.Id, true);
        Assert.Equal(HttpStatusCode.NoContent, (await AnswerAsync(client, lodgeEvent.Id, true)).StatusCode);
        Assert.Equal("coming", await StatusAsync(client, lodgeEvent.Id, memberId));

        await AnswerAsync(client, lodgeEvent.Id, false);
        Assert.Equal("not_coming", await StatusAsync(client, lodgeEvent.Id, memberId));
    }

    [Fact]
    public async Task Set_ByHost_Returns409HostIsComing()
    {
        var (hostId, host) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var evening = await CreateEveningAsync(host, hostId, FutureDate());

        await AssertConflictAsync("host_is_coming", await AnswerAsync(host, evening.Id, false));
    }

    [Fact]
    public async Task ChangingTheHost_MakesTheNewHostCome_AndGivesTheOldAnswerBack()
    {
        var (firstId, first) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var (secondId, second) = await api.CreateMemberAsync("Frederik Bøye", _ct);
        var evening = await CreateEveningAsync(first, firstId, FutureDate());
        await AnswerAsync(second, evening.Id, false);

        await UpdateEveningAsync(first, evening, evening.Date, secondId);
        Assert.Equal("no_answer", await StatusAsync(first, evening.Id, firstId));
        Assert.Equal("host", await StatusAsync(first, evening.Id, secondId));

        await UpdateEveningAsync(first, evening, evening.Date, firstId);
        Assert.Equal("host", await StatusAsync(first, evening.Id, firstId));
        Assert.Equal("not_coming", await StatusAsync(first, evening.Id, secondId));
    }

    [Fact]
    public async Task Set_OnPastEvent_Returns409EveningInPast()
    {
        var (_, client) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var past = await CreateEventAsync(client, PastDate());

        await AssertConflictAsync("evening_in_past", await AnswerAsync(client, past.Id, true));
    }

    [Fact]
    public async Task ChangingTheDate_ClearsTheAnswers_ButOtherEditsAndFailedMovesKeepThem()
    {
        var (memberId, client) = await api.CreateMemberAsync("Frederik Larsen", _ct);
        var lodgeEvent = await CreateEventAsync(client, FutureDate());
        var other = await CreateEventAsync(client, FutureDate());
        await AnswerAsync(client, lodgeEvent.Id, true);
        await AnswerAsync(client, other.Id, true);

        (await UpdateEventAsync(client, lodgeEvent.Id, lodgeEvent.Date, "Nyt navn")).EnsureSuccessStatusCode();
        Assert.Equal("coming", await StatusAsync(client, lodgeEvent.Id, memberId));

        await AssertConflictAsync("date_taken", await UpdateEventAsync(client, lodgeEvent.Id, other.Date, "Nyt navn"));
        Assert.Equal("coming", await StatusAsync(client, lodgeEvent.Id, memberId));

        (await UpdateEventAsync(client, lodgeEvent.Id, FutureDate(), "Nyt navn")).EnsureSuccessStatusCode();
        Assert.Equal("no_answer", await StatusAsync(client, lodgeEvent.Id, memberId));
        Assert.Equal("coming", await StatusAsync(client, other.Id, memberId));
    }

    [Fact]
    public async Task DeletingAnEveningWithAnswers_IsAllowed()
    {
        var (_, client) = await api.CreateMemberAsync("Andreas Kahlke", _ct);
        var lodgeEvent = await CreateEventAsync(client, FutureDate());
        await AnswerAsync(client, lodgeEvent.Id, true);

        var response = await client.DeleteAsync($"/api/evenings/{lodgeEvent.Id}", _ct);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.DoesNotContain(await GetAllAsync(client), e => e.EveningId == lodgeEvent.Id);
    }

    [Fact]
    public async Task Set_WithoutAnswer_Returns400Required()
    {
        var (_, client) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var lodgeEvent = await CreateEventAsync(client, FutureDate());

        var response = await client.PutAsJsonAsync($"/api/rsvps/{lodgeEvent.Id}", new { }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>(_ct);
        Assert.Equal("required", problem.GetProperty("errors").GetProperty("coming")[0].GetString());
    }

    [Fact]
    public async Task Set_OnUnknownEvening_Returns404()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);

        Assert.Equal(HttpStatusCode.NotFound, (await AnswerAsync(client, Guid.NewGuid(), true)).StatusCode);
    }

    [Theory]
    [InlineData("GET", "/api/rsvps")]
    [InlineData("PUT", "/api/rsvps/7b0f8f0e-6a35-4c52-9d0a-0f3c1f6f3a11")]
    public async Task NoToken_Returns401_AndNotInvitedOrNoName_Returns403(string method, string path)
    {
        var userId = Guid.NewGuid();
        await api.AddSupabaseUserAsync(userId, invited: false);
        var (_, nameless) = await api.CreateMemberAsync(null, _ct);

        var signedOut = await api.CreateClient().SendAsync(Request(method, path), _ct);
        var notInvited = await api.CreateClient().WithToken(TestTokens.For(userId)).SendAsync(Request(method, path), _ct);
        var noName = await nameless.SendAsync(Request(method, path), _ct);

        Assert.Equal(HttpStatusCode.Unauthorized, signedOut.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, notInvited.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, noName.StatusCode);
    }

    private static HttpRequestMessage Request(string method, string path) =>
        new(new HttpMethod(method), path) { Content = method is "PUT" ? JsonContent.Create(new { coming = true }) : null };

    private Task<HttpResponseMessage> AnswerAsync(HttpClient client, Guid eveningId, bool coming) =>
        client.PutAsJsonAsync($"/api/rsvps/{eveningId}", new { coming }, _ct);

    private async Task<List<EveningRsvpsResponse>> GetAllAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<List<EveningRsvpsResponse>>("/api/rsvps", _ct))!;

    private async Task<IReadOnlyList<RsvpMember>> MembersAsync(HttpClient client, Guid eveningId) =>
        (await GetAllAsync(client)).Single(e => e.EveningId == eveningId).Members;

    private async Task<string> StatusAsync(HttpClient client, Guid eveningId, Guid memberId) =>
        (await MembersAsync(client, eveningId)).Single(m => m.Id == memberId).Status;

    private async Task<EveningResponse> CreateEventAsync(HttpClient client, DateOnly date)
    {
        var response = await client.PostAsJsonAsync("/api/evenings", new { type = "event", date, name = "Julefrokost" }, _ct);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<EveningResponse>(_ct))!;
    }

    private async Task<EveningResponse> CreateEveningAsync(HttpClient client, Guid hostMemberId, DateOnly date)
    {
        var response = await client.PostAsJsonAsync("/api/evenings", new { date, hostMemberId, season = 1 }, _ct);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<EveningResponse>(_ct))!;
    }

    private async Task UpdateEveningAsync(HttpClient client, EveningResponse evening, DateOnly date, Guid hostMemberId)
    {
        var response = await client.PutAsJsonAsync(
            $"/api/evenings/{evening.Id}", new { date, hostMemberId, season = evening.Season }, _ct);
        response.EnsureSuccessStatusCode();
    }

    private Task<HttpResponseMessage> UpdateEventAsync(HttpClient client, Guid id, DateOnly date, string name) =>
        client.PutAsJsonAsync($"/api/evenings/{id}", new { type = "event", date, name }, _ct);

    private async Task AssertConflictAsync(string code, HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>(_ct);
        Assert.Equal(code, problem.GetProperty("code").GetString());
    }
}
