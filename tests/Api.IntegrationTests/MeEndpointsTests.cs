using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using LogeHub.Application.Members;

namespace LogeHub.Api.IntegrationTests;

public sealed class MeEndpointsTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task GetMe_WithoutToken_Returns401()
    {
        using var client = factory.CreateClient();

        var response = await client.GetAsync(new Uri("/api/me", UriKind.Relative), Ct);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetMe_WithTokenFromUnknownKey_Returns401()
    {
        using var client = factory.CreateClient();
        client.DefaultRequestHeaders.Authorization =
            new("Bearer", factory.Tokens.Create(Guid.NewGuid(), signWithUnknownKey: true));

        var response = await client.GetAsync(new Uri("/api/me", UriKind.Relative), Ct);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetMe_WithExpiredToken_Returns401()
    {
        using var client = factory.CreateClient();
        client.DefaultRequestHeaders.Authorization =
            new("Bearer", factory.Tokens.Create(Guid.NewGuid(), expires: DateTime.UtcNow.AddMinutes(-5)));

        var response = await client.GetAsync(new Uri("/api/me", UriKind.Relative), Ct);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetMe_BeforeRegistering_Returns403WithCode()
    {
        using var client = factory.CreateClientFor(Guid.NewGuid());

        var response = await client.GetAsync(new Uri("/api/me", UriKind.Relative), Ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal("Member.NotRegistered", await ReadProblemCodeAsync(response));
    }

    [Fact]
    public async Task PutMe_RegistersMemberWithDefaultName()
    {
        var userId = Guid.NewGuid();
        using var client = factory.CreateClientFor(userId, "kasper@example.dk");

        var put = await client.PutAsJsonAsync("/api/me", new UpdateMeRequest(), Ct);
        var get = await client.GetFromJsonAsync<MemberResponse>("/api/me", Ct);

        Assert.Equal(HttpStatusCode.OK, put.StatusCode);
        Assert.Equal(new MemberResponse(userId, "kasper", "kasper@example.dk"), get);
    }

    [Fact]
    public async Task PutMe_UpdatesDisplayName()
    {
        using var client = factory.CreateClientFor(Guid.NewGuid());
        await client.PutAsJsonAsync("/api/me", new UpdateMeRequest(), Ct);

        var response = await client.PutAsJsonAsync("/api/me", new UpdateMeRequest { DisplayName = "  Frede  " }, Ct);
        var member = await response.Content.ReadFromJsonAsync<MemberResponse>(Ct);

        Assert.Equal("Frede", member!.DisplayName);
    }

    [Fact]
    public async Task PutMe_WithTooLongDisplayName_Returns400WithFieldErrors()
    {
        using var client = factory.CreateClientFor(Guid.NewGuid());

        var response = await client.PutAsJsonAsync("/api/me", new UpdateMeRequest { DisplayName = new string('a', 51) }, Ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var problem = JsonDocument.Parse(await response.Content.ReadAsStringAsync(Ct));
        Assert.True(problem.RootElement.GetProperty("errors").TryGetProperty("DisplayName", out _));
    }

    [Fact]
    public async Task PutMe_WithoutEmailClaim_Returns400()
    {
        using var client = factory.CreateClientFor(Guid.NewGuid(), email: null);

        var response = await client.PutAsJsonAsync("/api/me", new UpdateMeRequest(), Ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("Member.Email.Missing", await ReadProblemCodeAsync(response));
    }

    private static async Task<string?> ReadProblemCodeAsync(HttpResponseMessage response)
    {
        using var problem = JsonDocument.Parse(await response.Content.ReadAsStringAsync(Ct));
        return problem.RootElement.GetProperty("code").GetString();
    }
}
