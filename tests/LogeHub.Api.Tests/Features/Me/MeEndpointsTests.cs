using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using LogeHub.Api.Features.Me;

namespace LogeHub.Api.Tests.Features.Me;

public sealed class MeEndpointsTests(ApiFactory api)
{
    private readonly CancellationToken _ct = TestContext.Current.CancellationToken;

    private async Task<(Guid Id, HttpClient Client)> InvitedUserAsync()
    {
        var id = Guid.NewGuid();
        await api.AddSupabaseUserAsync(id, invited: true);
        return (id, api.CreateClient().WithToken(TestTokens.For(id)));
    }

    [Fact]
    public async Task Get_InvitedUser_CreatesMemberWithoutName()
    {
        var (id, client) = await InvitedUserAsync();

        var response = await client.GetAsync("/api/me", _ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var me = await response.Content.ReadFromJsonAsync<MeResponse>(_ct);
        Assert.Equal(new MeResponse(id, null, $"{id:N}@example.test"), me);
    }

    [Fact]
    public async Task Get_SameUserTwice_ReturnsSameMember()
    {
        var (id, client) = await InvitedUserAsync();

        await client.GetAsync("/api/me", _ct);
        var me = await client.GetFromJsonAsync<MeResponse>("/api/me", _ct);

        Assert.Equal(id, me!.Id);
    }

    [Fact]
    public async Task Get_NoToken_Returns401()
    {
        var response = await api.CreateClient().GetAsync("/api/me", _ct);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Get_TokenSignedWithUntrustedKey_Returns401()
    {
        var id = Guid.NewGuid();
        await api.AddSupabaseUserAsync(id, invited: true);
        var client = api.CreateClient().WithToken(TestTokens.WithUntrustedKey(id));

        var response = await client.GetAsync("/api/me", _ct);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Get_UserWhoWasNotInvited_Returns403NotInvited()
    {
        var id = Guid.NewGuid();
        await api.AddSupabaseUserAsync(id, invited: false);
        var client = api.CreateClient().WithToken(TestTokens.For(id));

        var response = await client.GetAsync("/api/me", _ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal("not_invited", await ProblemCodeAsync(response));
    }

    [Fact]
    public async Task Get_UserUnknownToSupabase_Returns403NotInvited()
    {
        var client = api.CreateClient().WithToken(TestTokens.For(Guid.NewGuid()));

        var response = await client.GetAsync("/api/me", _ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal("not_invited", await ProblemCodeAsync(response));
    }

    [Fact]
    public async Task Put_ValidName_SetsTrimmedName()
    {
        var (id, client) = await InvitedUserAsync();

        var response = await client.PutAsJsonAsync("/api/me", new { name = "  Frederik Buur  " }, _ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var me = await client.GetFromJsonAsync<MeResponse>("/api/me", _ct);
        Assert.Equal("Frederik Buur", me!.Name);
        Assert.Equal(id, me.Id);
    }

    [Theory]
    [InlineData(null, "required")]
    [InlineData("", "required")]
    [InlineData("   ", "required")]
    [InlineData("x", null)]
    public async Task Put_NameValidation(string? name, string? expectedError)
    {
        var (_, client) = await InvitedUserAsync();

        var response = await client.PutAsJsonAsync("/api/me", new { name }, _ct);

        if (expectedError is null)
        {
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            return;
        }

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal([expectedError], await ValidationErrorsAsync(response, "name"));
    }

    [Fact]
    public async Task Put_NameLongerThan100Characters_Returns400MaxLength()
    {
        var (_, client) = await InvitedUserAsync();

        var response = await client.PutAsJsonAsync("/api/me", new { name = new string('a', 101) }, _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["max_length"], await ValidationErrorsAsync(response, "name"));
    }

    [Fact]
    public async Task Put_NameExactly100Characters_IsAccepted()
    {
        var (_, client) = await InvitedUserAsync();

        var response = await client.PutAsJsonAsync("/api/me", new { name = new string('a', 100) }, _ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Put_NameAlreadySet_Returns409()
    {
        var (_, client) = await InvitedUserAsync();
        await client.PutAsJsonAsync("/api/me", new { name = "Martin Jensen" }, _ct);

        var response = await client.PutAsJsonAsync("/api/me", new { name = "Someone Else" }, _ct);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("name_already_set", await ProblemCodeAsync(response));
        var me = await client.GetFromJsonAsync<MeResponse>("/api/me", _ct);
        Assert.Equal("Martin Jensen", me!.Name);
    }

    [Fact]
    public async Task Put_NoToken_Returns401()
    {
        var response = await api.CreateClient().PutAsJsonAsync("/api/me", new { name = "Andreas Kahlke" }, _ct);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    private async Task<string?> ProblemCodeAsync(HttpResponseMessage response)
    {
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync(_ct));
        return json.RootElement.GetProperty("code").GetString();
    }

    private async Task<string?[]> ValidationErrorsAsync(HttpResponseMessage response, string field)
    {
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync(_ct));
        return json.RootElement.GetProperty("errors").GetProperty(field)
            .EnumerateArray().Select(e => e.GetString()).ToArray();
    }
}
