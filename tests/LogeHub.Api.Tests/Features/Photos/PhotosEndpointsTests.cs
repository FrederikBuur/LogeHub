using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using LogeHub.Api.Features.Photos;

namespace LogeHub.Api.Tests.Features.Photos;

public sealed class PhotosEndpointsTests(ApiFactory api)
{
    private readonly CancellationToken _ct = TestContext.Current.CancellationToken;

    [Fact]
    public async Task Get_MemberWithName_ReturnsPhotosWithOneHourUrls()
    {
        Photo[] photos =
        [
            new("a.jpg", "http://supabase.test/storage/v1/object/sign/photos/a.jpg?token=a"),
            new("b.jpg", "http://supabase.test/storage/v1/object/sign/photos/b.jpg?token=b"),
        ];
        api.Photos.Photos = photos;
        var client = await MemberAsync(name: "Andreas Kahlke");

        var response = await client.GetAsync("/api/photos", _ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<PhotosResponse>(_ct);
        Assert.Equal(photos, body!.Photos);
        Assert.Equal(TimeSpan.FromHours(1), api.Photos.LastUrlLifetime);
    }

    [Fact]
    public async Task Get_NoToken_Returns401()
    {
        var response = await api.CreateClient().GetAsync("/api/photos", _ct);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Get_UserWhoWasNotInvited_Returns403NotInvited()
    {
        var id = Guid.NewGuid();
        await api.AddSupabaseUserAsync(id, invited: false);
        var client = api.CreateClient().WithToken(TestTokens.For(id));

        var response = await client.GetAsync("/api/photos", _ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal("not_invited", await ProblemCodeAsync(response));
    }

    [Fact]
    public async Task Get_MemberWithoutName_Returns403NameRequired()
    {
        var client = await MemberAsync(name: null);

        var response = await client.GetAsync("/api/photos", _ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal("name_required", await ProblemCodeAsync(response));
    }

    private async Task<HttpClient> MemberAsync(string? name)
    {
        var id = Guid.NewGuid();
        await api.AddSupabaseUserAsync(id, invited: true);
        var client = api.CreateClient().WithToken(TestTokens.For(id));
        if (name is not null)
        {
            var response = await client.PutAsJsonAsync("/api/me", new { name }, _ct);
            response.EnsureSuccessStatusCode();
        }

        return client;
    }

    private async Task<string?> ProblemCodeAsync(HttpResponseMessage response)
    {
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync(_ct));
        return json.RootElement.GetProperty("code").GetString();
    }
}
