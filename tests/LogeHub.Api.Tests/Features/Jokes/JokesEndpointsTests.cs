using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using LogeHub.Api.Features.Evenings;
using LogeHub.Api.Features.Jokes;
using LogeHub.Api.Features.Members;

namespace LogeHub.Api.Tests.Features.Jokes;

public sealed class JokesEndpointsTests(ApiFactory api)
{
    private static int _nextDay;

    private readonly CancellationToken _ct = TestContext.Current.CancellationToken;

    /// <summary>Dates no other test class uses: all tests share one database, with one evening or event per date.</summary>
    private static DateOnly FutureDate() => new DateOnly(2300, 1, 1).AddDays(Interlocked.Increment(ref _nextDay));

    private static DateOnly PastDate() => new DateOnly(1950, 1, 1).AddDays(Interlocked.Increment(ref _nextDay));

    [Fact]
    public async Task Create_OnEvent_Returns201WithTrimmedTextAndSpeaker()
    {
        var (memberId, client) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var evening = await CreateEventAsync(client, PastDate());

        var response = await client.PostAsJsonAsync(
            "/api/jokes", new { eveningId = evening.Id, text = "  Første linje\nAnden linje\n", saidByMemberId = memberId }, _ct);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var joke = await response.Content.ReadFromJsonAsync<JokeResponse>(_ct);
        Assert.Equal(new JokeResponse(joke!.Id, evening.Id, "Første linje\nAnden linje", new MemberResponse(memberId, "Martin Jensen")), joke);
        Assert.Contains(joke, await GetAllAsync(client));
    }

    [Fact]
    public async Task Create_OnEveningWithoutSpeaker_IsAllowed()
    {
        var (hostId, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var created = await client.PostAsJsonAsync("/api/evenings", new { date = PastDate(), hostMemberId = hostId, season = 1 }, _ct);
        var evening = await created.Content.ReadFromJsonAsync<EveningResponse>(_ct);

        var joke = await CreateAsync(client, evening!.Id, "En joke");

        Assert.Null(joke.SaidBy);
    }

    [Fact]
    public async Task Get_ReturnsJokesOldestFirst()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var evening = await CreateEventAsync(client, PastDate());
        var first = await CreateAsync(client, evening.Id, "Først");
        var second = await CreateAsync(client, evening.Id, "Derefter");

        var ours = (await GetAllAsync(client)).Where(j => j.EveningId == evening.Id);

        Assert.Equal([first, second], ours);
    }

    [Fact]
    public async Task Update_ByOtherMember_ChangesEverything()
    {
        var (speakerId, creator) = await api.CreateMemberAsync("Frederik Larsen", _ct);
        var (_, editor) = await api.CreateMemberAsync("Frederik Bøye", _ct);
        var before = await CreateEventAsync(creator, PastDate());
        var after = await CreateEventAsync(creator, PastDate());
        var created = await CreateAsync(creator, before.Id, "Før");

        var response = await editor.PutAsJsonAsync(
            $"/api/jokes/{created.Id}", new { eveningId = after.Id, text = "Efter", saidByMemberId = speakerId }, _ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var expected = new JokeResponse(created.Id, after.Id, "Efter", new MemberResponse(speakerId, "Frederik Larsen"));
        Assert.Equal(expected, await response.Content.ReadFromJsonAsync<JokeResponse>(_ct));
        Assert.Contains(expected, await GetAllAsync(creator));
    }

    [Fact]
    public async Task Update_WithoutSpeaker_ClearsSpeaker()
    {
        var (memberId, client) = await api.CreateMemberAsync("Andreas Kahlke", _ct);
        var evening = await CreateEventAsync(client, PastDate());
        var created = await CreateAsync(client, evening.Id, "En joke", memberId);

        await client.PutAsJsonAsync($"/api/jokes/{created.Id}", new { eveningId = evening.Id, text = "En joke" }, _ct);

        Assert.Contains(created with { SaidBy = null }, await GetAllAsync(client));
    }

    [Fact]
    public async Task Delete_RemovesJoke()
    {
        var (_, client) = await api.CreateMemberAsync("Andreas Kahlke", _ct);
        var evening = await CreateEventAsync(client, PastDate());
        var created = await CreateAsync(client, evening.Id, "Slet mig");

        var response = await client.DeleteAsync($"/api/jokes/{created.Id}", _ct);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.DoesNotContain(await GetAllAsync(client), j => j.Id == created.Id);
    }

    [Fact]
    public async Task Create_MissingFields_Returns400Required()
    {
        var (_, client) = await api.CreateMemberAsync("Martin Jensen", _ct);

        var response = await client.PostAsJsonAsync("/api/jokes", new { text = " \n " }, _ct);

        var errors = await ValidationErrorsAsync(response);
        Assert.Equal(["required"], errors["text"]);
        Assert.Equal(["required"], errors["eveningId"]);
    }

    [Fact]
    public async Task Create_TooLongTextAndUnknownIds_Returns400()
    {
        var (_, client) = await api.CreateMemberAsync("Martin Jensen", _ct);

        var response = await client.PostAsJsonAsync(
            "/api/jokes", new { eveningId = Guid.NewGuid(), text = new string('a', 501), saidByMemberId = Guid.NewGuid() }, _ct);

        var errors = await ValidationErrorsAsync(response);
        Assert.Equal(["max_length"], errors["text"]);
        Assert.Equal(["not_found"], errors["eveningId"]);
        Assert.Equal(["not_found"], errors["saidByMemberId"]);
    }

    [Fact]
    public async Task CreateAndUpdate_OnFutureEvent_Returns400InFuture()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var past = await CreateEventAsync(client, PastDate());
        var upcoming = await CreateEventAsync(client, FutureDate());
        var joke = await CreateAsync(client, past.Id, "En joke");

        var create = await client.PostAsJsonAsync("/api/jokes", new { eveningId = upcoming.Id, text = "For tidligt" }, _ct);
        var update = await client.PutAsJsonAsync($"/api/jokes/{joke.Id}", new { eveningId = upcoming.Id, text = "For tidligt" }, _ct);

        Assert.Equal(["in_future"], (await ValidationErrorsAsync(create))["eveningId"]);
        Assert.Equal(["in_future"], (await ValidationErrorsAsync(update))["eveningId"]);
    }

    [Fact]
    public async Task DeleteEvening_WithJokes_Returns409UntilTheJokesAreGone()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var evening = await CreateEventAsync(client, PastDate());
        var joke = await CreateAsync(client, evening.Id, "Behold mig");
        // Past events cannot be deleted at all, so move it to a date where it can.
        var move = await client.PutAsJsonAsync($"/api/evenings/{evening.Id}", new { type = "event", date = FutureDate(), name = "Julefrokost" }, _ct);
        move.EnsureSuccessStatusCode();

        var refused = await client.DeleteAsync($"/api/evenings/{evening.Id}", _ct);

        Assert.Equal(HttpStatusCode.Conflict, refused.StatusCode);
        var problem = await refused.Content.ReadFromJsonAsync<JsonElement>(_ct);
        Assert.Equal("evening_has_jokes", problem.GetProperty("code").GetString());
        Assert.Contains(joke, await GetAllAsync(client));

        await client.DeleteAsync($"/api/jokes/{joke.Id}", _ct);
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/evenings/{evening.Id}", _ct)).StatusCode);
    }

    [Theory]
    [InlineData("PUT")]
    [InlineData("DELETE")]
    public async Task UnknownJoke_Returns404(string method)
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Larsen", _ct);

        var response = await client.SendAsync(Request(method, $"/api/jokes/{Guid.NewGuid()}"), _ct);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Theory]
    [InlineData("GET", "/api/jokes")]
    [InlineData("POST", "/api/jokes")]
    [InlineData("PUT", "/api/jokes/7b0f8f0e-6a35-4c52-9d0a-0f3c1f6f3a11")]
    [InlineData("DELETE", "/api/jokes/7b0f8f0e-6a35-4c52-9d0a-0f3c1f6f3a11")]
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
        new(new HttpMethod(method), path) { Content = method is "POST" or "PUT" ? JsonContent.Create(new { text = "En joke" }) : null };

    private async Task<EveningResponse> CreateEventAsync(HttpClient client, DateOnly date)
    {
        var response = await client.PostAsJsonAsync("/api/evenings", new { type = "event", date, name = "Julefrokost" }, _ct);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<EveningResponse>(_ct))!;
    }

    private async Task<JokeResponse> CreateAsync(HttpClient client, Guid eveningId, string text, Guid? saidByMemberId = null)
    {
        var response = await client.PostAsJsonAsync("/api/jokes", new { eveningId, text, saidByMemberId }, _ct);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<JokeResponse>(_ct))!;
    }

    private async Task<List<JokeResponse>> GetAllAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<List<JokeResponse>>("/api/jokes", _ct))!;

    private async Task<Dictionary<string, string[]>> ValidationErrorsAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>(_ct);
        return problem.GetProperty("errors").Deserialize<Dictionary<string, string[]>>()!;
    }
}
