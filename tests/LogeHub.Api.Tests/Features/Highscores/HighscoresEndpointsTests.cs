using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using LogeHub.Api.Features.Highscores;

namespace LogeHub.Api.Tests.Features.Highscores;

/// <summary>All tests share one database, so they look only at the members they created.</summary>
public sealed class HighscoresEndpointsTests(ApiFactory api)
{
    private const string Runner = "/api/highscores/runner";

    private readonly CancellationToken _ct = TestContext.Current.CancellationToken;

    [Fact]
    public async Task Set_FirstScore_IsSavedAndReturnedWithTheMember()
    {
        var (memberId, client) = await api.CreateMemberAsync("Frederik Buur", _ct);

        var response = await SetAsync(client, 412);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var saved = Assert.Single((await ReadAsync(response)), h => h.Member.Id == memberId);
        Assert.Equal("Frederik Buur", saved.Member.Name);
        Assert.Equal(412, saved.Score);
        Assert.Equal(saved, Assert.Single(await GetAsync(client), h => h.Member.Id == memberId));
    }

    [Fact]
    public async Task Set_OnlyABetterScoreReplacesTheRecord()
    {
        var (memberId, client) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        await SetAsync(client, 200);
        var first = Assert.Single(await GetAsync(client), h => h.Member.Id == memberId);

        Assert.Equal(HttpStatusCode.OK, (await SetAsync(client, 199)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await SetAsync(client, 200)).StatusCode);
        // An equal score does not move the time either, which decides ties.
        Assert.Equal(first, Assert.Single(await GetAsync(client), h => h.Member.Id == memberId));

        await SetAsync(client, 201);
        Assert.Equal(201, Assert.Single(await GetAsync(client), h => h.Member.Id == memberId).Score);
    }

    [Fact]
    public async Task Set_FromTwoDevicesAtOnce_KeepsTheBest()
    {
        var (memberId, client) = await api.CreateMemberAsync("Frederik Bøye", _ct);

        await Task.WhenAll(new[] { 30, 90, 10, 70, 50 }.Select(score => SetAsync(client, score)));

        Assert.Equal(90, Assert.Single(await GetAsync(client), h => h.Member.Id == memberId).Score);
    }

    [Fact]
    public async Task Get_IsSortedByScore_ThenByWhoGotThereFirst_AndLeavesOutMembersWithoutARecord()
    {
        var (firstId, first) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var (secondId, second) = await api.CreateMemberAsync("Andreas Kahlke", _ct);
        var (bestId, best) = await api.CreateMemberAsync("Frederik Larsen", _ct);
        var (withoutId, without) = await api.CreateMemberAsync("Frederik Buur", _ct);
        await SetAsync(first, 5_000);
        await SetAsync(second, 5_000);
        await SetAsync(best, 5_001);

        var ids = (await GetAsync(without)).Select(h => h.Member.Id).ToList();

        Assert.Equal([bestId, firstId, secondId], ids.Where(id => id == bestId || id == firstId || id == secondId));
        Assert.DoesNotContain(withoutId, ids);
    }

    [Fact]
    public async Task Set_InOneGame_LeavesTheRecordInAnotherAlone()
    {
        var (memberId, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        await SetAsync(client, 300);

        var response = await client.PutAsJsonAsync("/api/highscores/hook", new { score = 120 }, _ct);

        Assert.Equal(120, Assert.Single(await ReadAsync(response), h => h.Member.Id == memberId).Score);
        Assert.Equal(300, Assert.Single(await GetAsync(client), h => h.Member.Id == memberId).Score);
    }

    [Theory]
    [InlineData("{}", "required")]
    [InlineData("""{ "score": 0 }""", "min")]
    [InlineData("""{ "score": -5 }""", "min")]
    [InlineData("""{ "score": 1000001 }""", "max")]
    public async Task Set_InvalidScore_Returns400(string body, string code)
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);

        var response = await client.PutAsync(Runner, new StringContent(body, System.Text.Encoding.UTF8, "application/json"), _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>(_ct);
        Assert.Equal(code, problem.GetProperty("errors").GetProperty("score")[0].GetString());
    }

    [Fact]
    public async Task UnknownGame_Returns404()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);

        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/api/highscores/ludo", _ct)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.PutAsJsonAsync("/api/highscores/ludo", new { score = 1 }, _ct)).StatusCode);
    }

    [Fact]
    public async Task NotSignedIn_Returns401()
    {
        var client = api.CreateClient();

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(Runner, _ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await SetAsync(client, 1)).StatusCode);
    }

    [Fact]
    public async Task NotInvited_Returns403NotInvited()
    {
        var userId = Guid.NewGuid();
        await api.AddSupabaseUserAsync(userId, invited: false);
        var client = api.CreateClient().WithToken(TestTokens.For(userId));

        await AssertForbiddenAsync(await client.GetAsync(Runner, _ct), "not_invited");
        await AssertForbiddenAsync(await SetAsync(client, 1), "not_invited");
    }

    [Fact]
    public async Task WithoutAName_Returns403NameRequired()
    {
        var (_, client) = await api.CreateMemberAsync(null, _ct);

        await AssertForbiddenAsync(await client.GetAsync(Runner, _ct), "name_required");
        await AssertForbiddenAsync(await SetAsync(client, 1), "name_required");
    }

    private Task<HttpResponseMessage> SetAsync(HttpClient client, int score) => client.PutAsJsonAsync(Runner, new { score }, _ct);

    private async Task<List<HighscoreResponse>> GetAsync(HttpClient client) => await ReadAsync(await client.GetAsync(Runner, _ct));

    private async Task<List<HighscoreResponse>> ReadAsync(HttpResponseMessage response)
    {
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<List<HighscoreResponse>>(_ct))!;
    }

    private async Task AssertForbiddenAsync(HttpResponseMessage response, string code)
    {
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>(_ct);
        Assert.Equal(code, problem.GetProperty("code").GetString());
    }
}
