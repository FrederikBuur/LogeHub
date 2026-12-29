using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using LogeHub.Api.Shared.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace LogeHub.Api.Tests.Features.GamePlays;

/// <summary>No endpoint returns the counts, so the tests read them from the database.</summary>
public sealed class GamePlaysEndpointsTests(ApiFactory api)
{
    private readonly CancellationToken _ct = TestContext.Current.CancellationToken;

    [Theory]
    [InlineData("runner")]
    [InlineData("hook")]
    [InlineData("meyer")]
    public async Task Count_EachPlayAddsOne(string game)
    {
        var (memberId, client) = await api.CreateMemberAsync("Frederik Buur", _ct);

        Assert.Equal(HttpStatusCode.NoContent, (await CountAsync(client, game, memberId)).StatusCode);
        Assert.Equal(1, await PlaysAsync(game, memberId));

        await CountAsync(client, game, memberId);
        Assert.Equal(2, await PlaysAsync(game, memberId));
    }

    [Fact]
    public async Task Count_IsKeptPerGame()
    {
        var (memberId, client) = await api.CreateMemberAsync("Frederik Bæk", _ct);

        await CountAsync(client, "runner", memberId);
        await CountAsync(client, "hook", memberId);
        await CountAsync(client, "hook", memberId);

        Assert.Equal(1, await PlaysAsync("runner", memberId));
        Assert.Equal(2, await PlaysAsync("hook", memberId));
        Assert.Equal(0, await PlaysAsync("meyer", memberId));
    }

    [Fact]
    public async Task Count_SeveralPlayers_AddsOneToEach_AlsoWhenOneIsListedTwice()
    {
        var (firstId, client) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var (secondId, _) = await api.CreateMemberAsync("Andreas Kahlke", _ct);
        var (outsideId, _) = await api.CreateMemberAsync("Frederik Larsen", _ct);
        await CountAsync(client, "meyer", firstId);

        await CountAsync(client, "meyer", firstId, secondId, firstId);

        Assert.Equal(2, await PlaysAsync("meyer", firstId));
        Assert.Equal(1, await PlaysAsync("meyer", secondId));
        Assert.Equal(0, await PlaysAsync("meyer", outsideId));
    }

    [Fact]
    public async Task Count_PlaysAtTheSameTime_AreAllCounted()
    {
        var (firstId, client) = await api.CreateMemberAsync("Frederik Bøye", _ct);
        var (secondId, _) = await api.CreateMemberAsync("Frederik Larsen", _ct);

        var responses = await Task.WhenAll(Enumerable.Range(0, 20).Select(i =>
            i % 2 == 0 ? CountAsync(client, "meyer", firstId, secondId) : CountAsync(client, "meyer", secondId, firstId)));

        Assert.All(responses, r => Assert.Equal(HttpStatusCode.NoContent, r.StatusCode));
        Assert.Equal(20, await PlaysAsync("meyer", firstId));
        Assert.Equal(20, await PlaysAsync("meyer", secondId));
    }

    [Theory]
    [InlineData("{}")]
    [InlineData("""{ "memberIds": [] }""")]
    public async Task Count_WithoutMembers_Returns400Required(string body)
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);

        var response = await client.PostAsync("/api/game-plays/runner", new StringContent(body, Encoding.UTF8, "application/json"), _ct);

        await AssertInvalidAsync(response, "required");
    }

    [Fact]
    public async Task Count_UnknownMember_Returns400NotFound_AndCountsNobody()
    {
        var (memberId, client) = await api.CreateMemberAsync("Frederik Buur", _ct);

        await AssertInvalidAsync(await CountAsync(client, "meyer", memberId, Guid.NewGuid()), "not_found");

        Assert.Equal(0, await PlaysAsync("meyer", memberId));
    }

    [Fact]
    public async Task UnknownGame_Returns404()
    {
        var (memberId, client) = await api.CreateMemberAsync("Frederik Buur", _ct);

        Assert.Equal(HttpStatusCode.NotFound, (await CountAsync(client, "ludo", memberId)).StatusCode);
    }

    [Fact]
    public async Task NotSignedIn_Returns401() =>
        Assert.Equal(HttpStatusCode.Unauthorized, (await CountAsync(api.CreateClient(), "runner", Guid.NewGuid())).StatusCode);

    [Fact]
    public async Task NotInvited_Returns403NotInvited()
    {
        var userId = Guid.NewGuid();
        await api.AddSupabaseUserAsync(userId, invited: false);

        await AssertForbiddenAsync(await CountAsync(api.ClientFor(userId), "runner", userId), "not_invited");
    }

    [Fact]
    public async Task WithoutAName_Returns403NameRequired()
    {
        var (memberId, client) = await api.CreateMemberAsync(null, _ct);

        await AssertForbiddenAsync(await CountAsync(client, "runner", memberId), "name_required");
    }

    private Task<HttpResponseMessage> CountAsync(HttpClient client, string game, params Guid[] memberIds) =>
        client.PostAsJsonAsync($"/api/game-plays/{game}", new { memberIds }, _ct);

    private async Task<int> PlaysAsync(string game, Guid memberId)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return await db.GamePlays.Where(p => p.Game == game && p.MemberId == memberId).Select(p => p.Count).SingleOrDefaultAsync(_ct);
    }

    private async Task AssertInvalidAsync(HttpResponseMessage response, string code)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>(_ct);
        Assert.Equal(code, problem.GetProperty("errors").GetProperty("memberIds")[0].GetString());
    }

    private async Task AssertForbiddenAsync(HttpResponseMessage response, string code)
    {
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>(_ct);
        Assert.Equal(code, problem.GetProperty("code").GetString());
    }
}
