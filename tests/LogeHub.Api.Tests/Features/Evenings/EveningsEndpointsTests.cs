using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using LogeHub.Api.Features.Evenings;
using LogeHub.Api.Features.Members;

namespace LogeHub.Api.Tests.Features.Evenings;

public sealed class EveningsEndpointsTests(ApiFactory api)
{
    private static int _nextDay;

    private readonly CancellationToken _ct = TestContext.Current.CancellationToken;

    /// <summary>
    /// A date no other test uses. All tests share one database, and two evenings cannot share a date.
    /// </summary>
    private static DateOnly FutureDate() => new DateOnly(2100, 1, 1).AddDays(Interlocked.Increment(ref _nextDay));

    private static DateOnly PastDate() => new DateOnly(2000, 1, 1).AddDays(Interlocked.Increment(ref _nextDay));

    [Fact]
    public async Task Create_ValidEvening_Returns201WithHost()
    {
        var (hostId, client) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var date = FutureDate();

        var response = await client.PostAsJsonAsync("/api/evenings", new { date, hostMemberId = hostId, theme = "  Mexicansk aften  ", season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var evening = await response.Content.ReadFromJsonAsync<EveningResponse>(_ct);
        Assert.Equal(date, evening!.Date);
        Assert.Equal("Mexicansk aften", evening.Theme);
        Assert.Equal(1, evening.Season);
        Assert.Equal(new MemberResponse(hostId, "Martin Jensen"), evening.Host);
        Assert.Equal($"/api/evenings/{evening.Id}", response.Headers.Location?.OriginalString);
    }

    [Fact]
    public async Task Create_PastDate_IsAllowed()
    {
        var (hostId, client) = await api.CreateMemberAsync("Andreas Kahlke", _ct);

        var response = await client.PostAsJsonAsync("/api/evenings", new { date = PastDate(), hostMemberId = hostId, theme = "Gammel aften", season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task Get_ReturnsEveningsOrderedByDate()
    {
        var (hostId, client) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var early = FutureDate();
        var late = FutureDate();
        var lateEvening = await CreateAsync(client, late, hostId, "Sen");
        var earlyEvening = await CreateAsync(client, early, hostId, "Tidlig");

        var evenings = await client.GetFromJsonAsync<List<EveningResponse>>("/api/evenings", _ct);

        Assert.Equal(evenings!.OrderBy(e => e.Date).Select(e => e.Id), evenings!.Select(e => e.Id));
        Assert.Contains(earlyEvening, evenings!);
        Assert.Contains(lateEvening, evenings!);
    }

    [Fact]
    public async Task GetById_ReturnsEvening()
    {
        var (hostId, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var created = await CreateAsync(client, FutureDate(), hostId, "Tema");

        var evening = await client.GetFromJsonAsync<EveningResponse>($"/api/evenings/{created.Id}", _ct);

        Assert.Equal(created, evening);
    }

    [Fact]
    public async Task Update_ChangesDateHostAndTheme()
    {
        var (creatorId, client) = await api.CreateMemberAsync("Frederik Larsen", _ct);
        var (newHostId, _) = await api.CreateMemberAsync("Frederik Bøye", _ct);
        var created = await CreateAsync(client, FutureDate(), creatorId, "Før");
        var newDate = FutureDate();

        var response = await client.PutAsJsonAsync($"/api/evenings/{created.Id}", new { date = newDate, hostMemberId = newHostId, season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        // A new host picks their own theme, and it is their secret, so the creator no longer sees it.
        var expected = new EveningResponse(created.Id, "evening", newDate, null, null, null, true, 1, new MemberResponse(newHostId, "Frederik Bøye"));
        Assert.Equal(expected, await response.Content.ReadFromJsonAsync<EveningResponse>(_ct));
        Assert.Equal(expected, await client.GetFromJsonAsync<EveningResponse>($"/api/evenings/{created.Id}", _ct));
        var newHostView = await (await api.ClientForAsync(newHostId, _ct)).GetFromJsonAsync<EveningResponse>($"/api/evenings/{created.Id}", _ct);
        Assert.Equal((null, false), (newHostView!.Theme, newHostView.ThemeHidden));
    }

    [Fact]
    public async Task Update_KeepingItsOwnDate_IsAllowed()
    {
        var (hostId, client) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var created = await CreateAsync(client, FutureDate(), hostId, "Før");

        var response = await client.PutAsJsonAsync($"/api/evenings/{created.Id}", new { date = created.Date, hostMemberId = hostId, theme = "Efter", season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Update_PastEvening_IsAllowed()
    {
        var (hostId, client) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var created = await CreateAsync(client, PastDate(), hostId, "Før");

        var response = await client.PutAsJsonAsync($"/api/evenings/{created.Id}", new { date = created.Date, hostMemberId = hostId, theme = "Efter", season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Create_DateTaken_Returns409DateTaken()
    {
        var (hostId, client) = await api.CreateMemberAsync("Andreas Kahlke", _ct);
        var date = FutureDate();
        await CreateAsync(client, date, hostId, "Først");

        var response = await client.PostAsJsonAsync("/api/evenings", new { date, hostMemberId = hostId, theme = "Bagefter", season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("date_taken", await ProblemCodeAsync(response));
    }

    [Fact]
    public async Task Update_ToDateTaken_Returns409DateTaken()
    {
        var (hostId, client) = await api.CreateMemberAsync("Andreas Kahlke", _ct);
        var taken = await CreateAsync(client, FutureDate(), hostId, "Først");
        var other = await CreateAsync(client, FutureDate(), hostId, "Anden");

        var response = await client.PutAsJsonAsync($"/api/evenings/{other.Id}", new { date = taken.Date, hostMemberId = hostId, theme = "Anden", season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("date_taken", await ProblemCodeAsync(response));
        Assert.Equal(other, await client.GetFromJsonAsync<EveningResponse>($"/api/evenings/{other.Id}", _ct));
    }

    [Fact]
    public async Task Create_MissingFields_Returns400WithErrorPerField()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);

        var response = await client.PostAsJsonAsync("/api/evenings", new { theme = "   " }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = await ValidationErrorsAsync(response);
        Assert.Equal(["required"], errors["date"]);
        Assert.Equal(["required"], errors["hostMemberId"]);
        Assert.False(errors.ContainsKey("theme")); // The theme is optional.
        Assert.Equal(["required"], errors["season"]);
    }

    [Fact]
    public async Task Create_SeasonBelowOne_Returns400()
    {
        var (hostId, client) = await api.CreateMemberAsync("Frederik Buur", _ct);

        var response = await client.PostAsJsonAsync("/api/evenings", new { date = FutureDate(), hostMemberId = hostId, theme = "Tema", season = 0 }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["min"], (await ValidationErrorsAsync(response))["season"]);
    }

    [Fact]
    public async Task Create_ThemeTooLongAndUnknownHost_Returns400()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);

        var response = await client.PostAsJsonAsync("/api/evenings", new { date = FutureDate(), hostMemberId = Guid.NewGuid(), theme = new string('x', 101), season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = await ValidationErrorsAsync(response);
        Assert.Equal(["not_found"], errors["hostMemberId"]);
        Assert.Equal(["max_length"], errors["theme"]);
    }

    [Fact]
    public async Task Create_HostWithoutName_Returns400()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var (withoutNameId, withoutNameClient) = await api.CreateMemberAsync(null, _ct);
        (await withoutNameClient.GetAsync("/api/me", _ct)).EnsureSuccessStatusCode(); // Creates the member row.

        var response = await client.PostAsJsonAsync("/api/evenings", new { date = FutureDate(), hostMemberId = withoutNameId, theme = "Tema", season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["not_found"], (await ValidationErrorsAsync(response))["hostMemberId"]);
    }

    [Fact]
    public async Task Update_InvalidTheme_Returns400()
    {
        var (hostId, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var created = await CreateAsync(client, FutureDate(), hostId, "Tema");

        var response = await client.PutAsJsonAsync($"/api/evenings/{created.Id}", new { date = created.Date, hostMemberId = hostId, theme = new string('x', 101), season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["max_length"], (await ValidationErrorsAsync(response))["theme"]);
    }

    [Fact]
    public async Task UpcomingTheme_IsHiddenFromEveryoneButTheHost()
    {
        var (hostId, host) = await api.CreateMemberAsync("Frederik Bøye", _ct);
        var (_, other) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var created = await CreateAsync(host, FutureDate(), hostId, "Hemmeligt");

        var hostView = await host.GetFromJsonAsync<EveningResponse>($"/api/evenings/{created.Id}", _ct);
        var otherView = await other.GetFromJsonAsync<EveningResponse>($"/api/evenings/{created.Id}", _ct);
        var otherList = await other.GetFromJsonAsync<List<EveningResponse>>("/api/evenings", _ct);

        Assert.Equal(("Hemmeligt", false), (hostView!.Theme, hostView.ThemeHidden));
        Assert.Equal((null, true), (otherView!.Theme, otherView.ThemeHidden));
        Assert.Equal(otherView, Assert.Single(otherList!, e => e.Id == created.Id));
    }

    [Fact]
    public async Task PastTheme_IsShownToEveryone()
    {
        var (hostId, host) = await api.CreateMemberAsync("Frederik Bøye", _ct);
        var (_, other) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var past = await CreateAsync(host, PastDate(), hostId, "Afsløret");

        var otherView = await other.GetFromJsonAsync<EveningResponse>($"/api/evenings/{past.Id}", _ct);

        Assert.Equal(("Afsløret", false), (otherView!.Theme, otherView.ThemeHidden));
    }

    [Fact]
    public async Task Create_ForAnotherHost_WithoutTheme_IsAllowed_AndWithTheme_Returns400()
    {
        var (_, creator) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var (hostId, _) = await api.CreateMemberAsync("Andreas Kahlke", _ct);

        var withTheme = await creator.PostAsJsonAsync("/api/evenings", new { date = FutureDate(), hostMemberId = hostId, theme = "Gæt", season = 1 }, _ct);
        var withoutTheme = await creator.PostAsJsonAsync("/api/evenings", new { date = FutureDate(), hostMemberId = hostId, season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, withTheme.StatusCode);
        Assert.Equal(["not_allowed"], (await ValidationErrorsAsync(withTheme))["theme"]);
        Assert.Equal(HttpStatusCode.Created, withoutTheme.StatusCode);
        var evening = await withoutTheme.Content.ReadFromJsonAsync<EveningResponse>(_ct);
        Assert.True(evening!.ThemeHidden);
    }

    [Fact]
    public async Task Create_PastEveningForAnotherHost_WithTheme_IsAllowed()
    {
        var (_, creator) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var (hostId, _) = await api.CreateMemberAsync("Andreas Kahlke", _ct);

        var response = await creator.PostAsJsonAsync("/api/evenings", new { date = PastDate(), hostMemberId = hostId, theme = "Mexico", season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal("Mexico", (await response.Content.ReadFromJsonAsync<EveningResponse>(_ct))!.Theme);
    }

    [Fact]
    public async Task Update_SecretEveningByOtherMember_KeepsThemeAndRejectsNewTheme()
    {
        var (hostId, host) = await api.CreateMemberAsync("Frederik Larsen", _ct);
        var (_, other) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var created = await CreateAsync(host, FutureDate(), hostId, "Hemmeligt");
        var newDate = FutureDate();

        var withTheme = await other.PutAsJsonAsync($"/api/evenings/{created.Id}", new { date = newDate, hostMemberId = hostId, theme = "Gæt", season = 2 }, _ct);
        var withoutTheme = await other.PutAsJsonAsync($"/api/evenings/{created.Id}", new { date = newDate, hostMemberId = hostId, season = 2 }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, withTheme.StatusCode);
        Assert.Equal(["not_allowed"], (await ValidationErrorsAsync(withTheme))["theme"]);
        Assert.Equal(HttpStatusCode.OK, withoutTheme.StatusCode);
        var hostView = await host.GetFromJsonAsync<EveningResponse>($"/api/evenings/{created.Id}", _ct);
        Assert.Equal(("Hemmeligt", newDate, 2), (hostView!.Theme, hostView.Date, hostView.Season));
    }

    [Fact]
    public async Task Update_SecretEveningByOtherMember_ToPastDate_Returns400AndKeepsTheSecret()
    {
        var (hostId, host) = await api.CreateMemberAsync("Frederik Larsen", _ct);
        var (_, other) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var created = await CreateAsync(host, FutureDate(), hostId, "Hemmeligt");

        var response = await other.PutAsJsonAsync($"/api/evenings/{created.Id}", new { date = PastDate(), hostMemberId = hostId, season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["not_allowed"], (await ValidationErrorsAsync(response))["date"]);
        var otherView = await other.GetFromJsonAsync<EveningResponse>($"/api/evenings/{created.Id}", _ct);
        Assert.Equal((created.Date, true), (otherView!.Date, otherView.ThemeHidden));
    }

    [Fact]
    public async Task Update_NewHostOfUpcomingEvening_ClearsThemeAndRejectsTheme()
    {
        var (hostId, host) = await api.CreateMemberAsync("Frederik Larsen", _ct);
        var (newHostId, newHost) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var created = await CreateAsync(host, FutureDate(), hostId, "Gammel vært");

        var withTheme = await host.PutAsJsonAsync($"/api/evenings/{created.Id}", new { date = created.Date, hostMemberId = newHostId, theme = "Til ny vært", season = 1 }, _ct);
        var withoutTheme = await host.PutAsJsonAsync($"/api/evenings/{created.Id}", new { date = created.Date, hostMemberId = newHostId, season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, withTheme.StatusCode);
        Assert.Equal(["not_allowed"], (await ValidationErrorsAsync(withTheme))["theme"]);
        Assert.Equal(HttpStatusCode.OK, withoutTheme.StatusCode);
        var newHostView = await newHost.GetFromJsonAsync<EveningResponse>($"/api/evenings/{created.Id}", _ct);
        Assert.Null(newHostView!.Theme);
    }

    [Fact]
    public async Task Update_NewHostOfHeldEvening_KeepsTheme()
    {
        var (hostId, host) = await api.CreateMemberAsync("Frederik Larsen", _ct);
        var (newHostId, _) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var created = await CreateAsync(host, PastDate(), hostId, "Afholdt");

        var response = await host.PutAsJsonAsync($"/api/evenings/{created.Id}", new { date = created.Date, hostMemberId = newHostId, theme = "Afholdt", season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Afholdt", (await response.Content.ReadFromJsonAsync<EveningResponse>(_ct))!.Theme);
    }

    [Fact]
    public async Task Update_HeldEveningByOtherMember_CanChangeTheme()
    {
        var (hostId, host) = await api.CreateMemberAsync("Frederik Larsen", _ct);
        var (_, other) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var created = await CreateAsync(host, PastDate(), hostId, "Stavefejl");

        var response = await other.PutAsJsonAsync($"/api/evenings/{created.Id}", new { date = created.Date, hostMemberId = hostId, theme = "Rettet", season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Rettet", (await response.Content.ReadFromJsonAsync<EveningResponse>(_ct))!.Theme);
    }

    [Fact]
    public async Task Delete_UpcomingEvening_Returns204AndRemovesIt()
    {
        var (hostId, client) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var created = await CreateAsync(client, FutureDate(), hostId, "Fejl");

        var response = await client.DeleteAsync($"/api/evenings/{created.Id}", _ct);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/evenings/{created.Id}", _ct)).StatusCode);
    }

    [Fact]
    public async Task Delete_EveningToday_IsAllowed()
    {
        var (hostId, client) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(DateTimeOffset.UtcNow, TimeZoneInfo.FindSystemTimeZoneById("Europe/Copenhagen")).DateTime);
        var existing = await client.GetFromJsonAsync<List<EveningResponse>>("/api/evenings", _ct);
        Assert.DoesNotContain(existing!, e => e.Date == today);
        var created = await CreateAsync(client, today, hostId, "I aften");

        var response = await client.DeleteAsync($"/api/evenings/{created.Id}", _ct);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task Delete_PastEvening_Returns409EveningInPast()
    {
        var (hostId, client) = await api.CreateMemberAsync("Frederik Bæk", _ct);
        var created = await CreateAsync(client, PastDate(), hostId, "Minde");

        var response = await client.DeleteAsync($"/api/evenings/{created.Id}", _ct);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("evening_in_past", await ProblemCodeAsync(response));
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync($"/api/evenings/{created.Id}", _ct)).StatusCode);
    }

    [Fact]
    public async Task CreateEvent_ReturnsNameAndPlaceWithoutHostSeasonOrTheme()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var (_, other) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var date = FutureDate();

        var response = await client.PostAsJsonAsync("/api/evenings", new { type = "event", date, name = "  Julefrokost  ", place = " Tivoli " }, _ct);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<EveningResponse>(_ct);
        Assert.Equal(new EveningResponse(created!.Id, "event", date, "Julefrokost", "Tivoli", null, false, null, null), created);
        // Nothing about an event is secret, and it is in the same list as the evenings.
        var otherList = await other.GetFromJsonAsync<List<EveningResponse>>("/api/evenings", _ct);
        Assert.Equal(created, Assert.Single(otherList!, e => e.Id == created.Id));
    }

    [Fact]
    public async Task CreateEvent_IgnoresTheFieldsOfAnEvening()
    {
        var (memberId, client) = await api.CreateMemberAsync("Frederik Buur", _ct);

        var response = await client.PostAsJsonAsync(
            "/api/evenings", new { type = "event", date = FutureDate(), name = "Julefrokost", hostMemberId = memberId, theme = "Jul", season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<EveningResponse>(_ct);
        Assert.Equal((null, null, null), (created!.Host, created.Theme, created.Season));
    }

    [Fact]
    public async Task CreateEvent_MissingFields_Returns400()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);

        var response = await client.PostAsJsonAsync("/api/evenings", new { type = "event", name = "  " }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = await ValidationErrorsAsync(response);
        Assert.Equal(["date", "name"], errors.Keys.Order());
        Assert.Equal(["required"], errors["date"]);
        Assert.Equal(["required"], errors["name"]);
    }

    [Fact]
    public async Task CreateEvent_NameAndPlaceTooLong_Returns400()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var tooLong = new string('x', 101);

        var response = await client.PostAsJsonAsync("/api/evenings", new { type = "event", date = FutureDate(), name = tooLong, place = tooLong }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = await ValidationErrorsAsync(response);
        Assert.Equal(["max_length"], errors["name"]);
        Assert.Equal(["max_length"], errors["place"]);
    }

    [Fact]
    public async Task Create_UnknownType_Returns400()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);

        var response = await client.PostAsJsonAsync("/api/evenings", new { type = "party", date = FutureDate(), name = "Fest" }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["not_allowed"], (await ValidationErrorsAsync(response))["type"]);
    }

    [Fact]
    public async Task CreateEvent_OnTheDateOfAnEvening_Returns409DateTaken()
    {
        var (hostId, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var evening = await CreateAsync(client, FutureDate(), hostId, "Tema");

        var response = await client.PostAsJsonAsync("/api/evenings", new { type = "event", date = evening.Date, name = "Julefrokost" }, _ct);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("date_taken", await ProblemCodeAsync(response));
    }

    [Fact]
    public async Task UpdateEvent_ByOtherMember_ChangesDateNameAndPlace()
    {
        var (_, creator) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var (_, other) = await api.CreateMemberAsync("Martin Jensen", _ct);
        var created = await CreateEventAsync(creator, FutureDate());
        var newDate = PastDate();

        var response = await other.PutAsJsonAsync($"/api/evenings/{created.Id}", new { date = newDate, name = "Nytårskur" }, _ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var expected = created with { Date = newDate, Name = "Nytårskur", Place = null };
        Assert.Equal(expected, await response.Content.ReadFromJsonAsync<EveningResponse>(_ct));
        Assert.Equal(expected, await creator.GetFromJsonAsync<EveningResponse>($"/api/evenings/{created.Id}", _ct));
    }

    [Fact]
    public async Task UpdateEvent_MissingName_Returns400()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var created = await CreateEventAsync(client, FutureDate());

        var response = await client.PutAsJsonAsync($"/api/evenings/{created.Id}", new { date = created.Date }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["required"], (await ValidationErrorsAsync(response))["name"]);
    }

    [Fact]
    public async Task Update_ToTheOtherType_Returns400()
    {
        var (hostId, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var evening = await CreateAsync(client, FutureDate(), hostId, "Tema");
        var lodgeEvent = await CreateEventAsync(client, FutureDate());

        var toEvent = await client.PutAsJsonAsync($"/api/evenings/{evening.Id}", new { type = "event", date = evening.Date, name = "Julefrokost" }, _ct);
        var toEvening = await client.PutAsJsonAsync($"/api/evenings/{lodgeEvent.Id}", new { type = "evening", date = lodgeEvent.Date, hostMemberId = hostId, season = 1 }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, toEvent.StatusCode);
        Assert.Equal(["not_allowed"], (await ValidationErrorsAsync(toEvent))["type"]);
        Assert.Equal(HttpStatusCode.BadRequest, toEvening.StatusCode);
        Assert.Equal(["not_allowed"], (await ValidationErrorsAsync(toEvening))["type"]);
    }

    [Fact]
    public async Task DeleteEvent_OnlyWhenNotPast()
    {
        var (_, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var upcoming = await CreateEventAsync(client, FutureDate());
        var past = await CreateEventAsync(client, PastDate());

        var deleteUpcoming = await client.DeleteAsync($"/api/evenings/{upcoming.Id}", _ct);
        var deletePast = await client.DeleteAsync($"/api/evenings/{past.Id}", _ct);

        Assert.Equal(HttpStatusCode.NoContent, deleteUpcoming.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, deletePast.StatusCode);
        Assert.Equal("evening_in_past", await ProblemCodeAsync(deletePast));
    }

    [Theory]
    [InlineData("GET")]
    [InlineData("PUT")]
    [InlineData("DELETE")]
    public async Task UnknownEvening_Returns404(string method)
    {
        var (hostId, client) = await api.CreateMemberAsync("Frederik Buur", _ct);
        var request = new HttpRequestMessage(new HttpMethod(method), $"/api/evenings/{Guid.NewGuid()}");
        if (method == "PUT")
        {
            request.Content = JsonContent.Create(new { date = FutureDate(), hostMemberId = hostId, theme = "Tema", season = 1 });
        }

        var response = await client.SendAsync(request, _ct);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Theory]
    [InlineData("GET", "/api/evenings")]
    [InlineData("POST", "/api/evenings")]
    [InlineData("GET", "/api/evenings/00000000-0000-0000-0000-000000000001")]
    [InlineData("PUT", "/api/evenings/00000000-0000-0000-0000-000000000001")]
    [InlineData("DELETE", "/api/evenings/00000000-0000-0000-0000-000000000001")]
    public async Task NoToken_Returns401(string method, string path)
    {
        var response = await api.CreateClient().SendAsync(Request(method, path), _ct);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("GET", "/api/evenings")]
    [InlineData("POST", "/api/evenings")]
    [InlineData("DELETE", "/api/evenings/00000000-0000-0000-0000-000000000001")]
    public async Task UserWhoWasNotInvited_Returns403(string method, string path)
    {
        var id = Guid.NewGuid();
        await api.AddSupabaseUserAsync(id, invited: false);
        var client = api.CreateClient().WithToken(TestTokens.For(id));

        var response = await client.SendAsync(Request(method, path), _ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal("not_invited", await ProblemCodeAsync(response));
    }

    [Fact]
    public async Task MemberWithoutName_Returns403NameRequired()
    {
        var (_, client) = await api.CreateMemberAsync(null, _ct);

        var response = await client.GetAsync("/api/evenings", _ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal("name_required", await ProblemCodeAsync(response));
    }

    private static HttpRequestMessage Request(string method, string path) =>
        new(new HttpMethod(method), path)
        {
            Content = method is "POST" or "PUT" ? JsonContent.Create(new { date = FutureDate(), hostMemberId = Guid.NewGuid(), theme = "Tema", season = 1 }) : null,
        };

    private async Task<EveningResponse> CreateAsync(HttpClient client, DateOnly date, Guid hostId, string theme)
    {
        var response = await client.PostAsJsonAsync("/api/evenings", new { date, hostMemberId = hostId, theme, season = 1 }, _ct);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<EveningResponse>(_ct))!;
    }

    private async Task<EveningResponse> CreateEventAsync(HttpClient client, DateOnly date)
    {
        var response = await client.PostAsJsonAsync("/api/evenings", new { type = "event", date, name = "Julefrokost", place = "Tivoli" }, _ct);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<EveningResponse>(_ct))!;
    }

    private async Task<string?> ProblemCodeAsync(HttpResponseMessage response)
    {
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync(_ct));
        return json.RootElement.GetProperty("code").GetString();
    }

    private async Task<Dictionary<string, string[]>> ValidationErrorsAsync(HttpResponseMessage response)
    {
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync(_ct));
        return json.RootElement.GetProperty("errors").Deserialize<Dictionary<string, string[]>>()!;
    }
}
