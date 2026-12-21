using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using LogeHub.Api.Features.Games;
using LogeHub.Api.Features.Members;

namespace LogeHub.Api.Tests.Features.Games;

public sealed class GamesEndpointsTests(ApiFactory api)
{
    private readonly CancellationToken _ct = TestContext.Current.CancellationToken;

    /// <summary>A name no other test uses. All tests share one database, and two games cannot share a name.</summary>
    private static string UniqueName(string name) => $"{name} {Guid.NewGuid().ToString("N")[..12]}";

    [Fact]
    public async Task Create_ValidGame_Returns201WithRulesAndEditor()
    {
        var (memberId, client) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var name = UniqueName("Beer pong");
        var rules = "- 6 kopper\n- Bounce tæller dobbelt";

        var response = await client.PostAsJsonAsync("/api/games", new { name = $"  {name}  ", players = " 4 ", rules = $"\n{rules}\n\n" }, _ct);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var game = await response.Content.ReadFromJsonAsync<GameResponse>(_ct);
        Assert.Equal((name, "4", rules), (game!.Name, game.Players, game.Rules));
        Assert.Equal(new MemberResponse(memberId, "Martin Jensen"), game.UpdatedBy);
        Assert.Equal($"/api/games/{game.Id}", response.Headers.Location?.OriginalString);
    }

    [Fact]
    public async Task Create_WithoutPlayers_IsAllowed()
    {
        var (_, client) = await api.CreateMemberAsync("Andreas Kahlke", _ct);

        var game = await CreateAsync(client, UniqueName("Yatzy"), players: "   ");

        Assert.Null(game.Players);
    }

    [Fact]
    public async Task Get_ReturnsGamesSortedByNameWithoutRules()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var prefix = Guid.NewGuid().ToString("N")[..8];
        var later = await CreateAsync(client, $"{prefix} b");
        var earlier = await CreateAsync(client, $"{prefix} A");

        var json = await client.GetStringAsync("/api/games", _ct);
        var games = JsonSerializer.Deserialize<List<GameSummaryResponse>>(json, JsonSerializerOptions.Web);

        var ours = games!.Where(g => g.Name.StartsWith(prefix)).Select(g => g.Id);
        Assert.Equal([earlier.Id, later.Id], ours);
        Assert.DoesNotContain("rules", json);
    }

    [Fact]
    public async Task GetById_ReturnsGame()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var created = await CreateAsync(client, UniqueName("Plump"));

        var game = await client.GetFromJsonAsync<GameResponse>($"/api/games/{created.Id}", _ct);

        AssertSameGame(created, game!);
    }

    [Fact]
    public async Task Update_ChangesGameAndEditor()
    {
        var (_, creator) = await api.CreateMemberAsync("Frederik Larsen", _ct);
        var (editorId, editor) = await api.CreateMemberAsync("Frederik Bøye", _ct);
        var created = await CreateAsync(creator, UniqueName("Før"));
        var newName = UniqueName("Efter");

        var response = await editor.PutAsJsonAsync($"/api/games/{created.Id}", new { name = newName, players = "2-6", rules = "Nye regler" }, _ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var game = await creator.GetFromJsonAsync<GameResponse>($"/api/games/{created.Id}", _ct);
        Assert.Equal((newName, "2-6", "Nye regler"), (game!.Name, game.Players, game.Rules));
        Assert.Equal(new MemberResponse(editorId, "Frederik Bøye"), game.UpdatedBy);
        AssertSameGame(game, (await response.Content.ReadFromJsonAsync<GameResponse>(_ct))!);
    }

    [Fact]
    public async Task Update_KeepingItsOwnName_IsAllowed()
    {
        var (_, client) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var created = await CreateAsync(client, UniqueName("Mejer"));

        var response = await client.PutAsJsonAsync($"/api/games/{created.Id}", new { name = created.Name.ToUpperInvariant(), rules = "Nye regler" }, _ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Delete_RemovesGame()
    {
        var (_, client) = await api.CreateMemberAsync("Andreas Kahlke", _ct);
        var created = await CreateAsync(client, UniqueName("Slet mig"));

        var response = await client.DeleteAsync($"/api/games/{created.Id}", _ct);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/games/{created.Id}", _ct)).StatusCode);
    }

    [Fact]
    public async Task Create_NameTakenIgnoringCase_Returns409NameTaken()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var name = UniqueName("Kniv");
        await CreateAsync(client, name);

        var response = await client.PostAsJsonAsync("/api/games", new { name = name.ToUpperInvariant(), rules = "Regler" }, _ct);

        await AssertCodeAsync(response, HttpStatusCode.Conflict, "name_taken");
    }

    [Fact]
    public async Task Update_ToTakenName_Returns409NameTaken()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var taken = await CreateAsync(client, UniqueName("Taget"));
        var other = await CreateAsync(client, UniqueName("Andet"));

        var response = await client.PutAsJsonAsync($"/api/games/{other.Id}", new { name = taken.Name, rules = "Regler" }, _ct);

        await AssertCodeAsync(response, HttpStatusCode.Conflict, "name_taken");
    }

    [Fact]
    public async Task Create_MissingFields_Returns400WithErrorsPerField()
    {
        var (_, client) = await api.CreateMemberAsync("Martin Jensen", _ct);

        var response = await client.PostAsJsonAsync("/api/games", new { name = "  ", rules = "\n " }, _ct);

        var errors = await ValidationErrorsAsync(response);
        Assert.Equal(["required"], errors["name"]);
        Assert.Equal(["required"], errors["rules"]);
    }

    [Fact]
    public async Task Create_TooLongFields_Returns400MaxLength()
    {
        var (_, client) = await api.CreateMemberAsync("Martin Jensen", _ct);

        var response = await client.PostAsJsonAsync(
            "/api/games", new { name = new string('a', 61), players = new string('b', 31), rules = new string('c', 10_001) }, _ct);

        var errors = await ValidationErrorsAsync(response);
        Assert.Equal(["max_length"], errors["name"]);
        Assert.Equal(["max_length"], errors["players"]);
        Assert.Equal(["max_length"], errors["rules"]);
    }

    [Fact]
    public async Task Update_InvalidFields_Returns400()
    {
        var (_, client) = await api.CreateMemberAsync("Andreas Kahlke", _ct);
        var created = await CreateAsync(client, UniqueName("Gyldig"));

        var response = await client.PutAsJsonAsync($"/api/games/{created.Id}", new { name = "", rules = "Regler" }, _ct);

        Assert.Equal(["required"], (await ValidationErrorsAsync(response))["name"]);
    }

    [Theory]
    [InlineData("GET")]
    [InlineData("PUT")]
    [InlineData("DELETE")]
    public async Task UnknownGame_Returns404(string method)
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Larsen", _ct);
        var request = new HttpRequestMessage(new HttpMethod(method), $"/api/games/{Guid.NewGuid()}");
        if (method == "PUT")
        {
            request.Content = JsonContent.Create(new { name = UniqueName("Ingen"), rules = "Regler" });
        }

        var response = await client.SendAsync(request, _ct);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Get_NoToken_Returns401()
    {
        var response = await api.CreateClient().GetAsync("/api/games", _ct);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Create_UserWhoWasNotInvited_Returns403()
    {
        var id = Guid.NewGuid();
        await api.AddSupabaseUserAsync(id, invited: false);

        var response = await api.CreateClient().WithToken(TestTokens.For(id))
            .PostAsJsonAsync("/api/games", new { name = UniqueName("Ikke inviteret"), rules = "Regler" }, _ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Get_MemberWithoutName_Returns403()
    {
        var (_, client) = await api.CreateMemberAsync(null, _ct);

        var response = await client.GetAsync("/api/games", _ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    /// <summary>PostgreSQL stores timestamps in microseconds, so a saved game's time can differ from the response by less than one.</summary>
    private static void AssertSameGame(GameResponse expected, GameResponse actual)
    {
        Assert.Equal(expected with { UpdatedAt = default }, actual with { UpdatedAt = default });
        Assert.Equal(expected.UpdatedAt, actual.UpdatedAt, TimeSpan.FromMilliseconds(1));
    }

    private async Task<GameResponse> CreateAsync(HttpClient client, string name, string? players = null)
    {
        var response = await client.PostAsJsonAsync("/api/games", new { name, players, rules = "Regler" }, _ct);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<GameResponse>(_ct))!;
    }

    private async Task<Dictionary<string, string[]>> ValidationErrorsAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>(_ct);
        return problem.GetProperty("errors").Deserialize<Dictionary<string, string[]>>()!;
    }

    private async Task AssertCodeAsync(HttpResponseMessage response, HttpStatusCode status, string code)
    {
        Assert.Equal(status, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>(_ct);
        Assert.Equal(code, problem.GetProperty("code").GetString());
    }
}
