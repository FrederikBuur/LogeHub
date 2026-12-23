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
            new("a.jpg", "http://supabase.test/storage/v1/object/sign/photos/a.jpg?token=a", "http://supabase.test/storage/v1/object/sign/photos/small/a.jpg?token=sa"),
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

    [Fact]
    public async Task Post_Jpeg_StoresItUnderANewNameAndReturnsIt()
    {
        var client = await MemberAsync(name: "Andreas Kahlke");
        byte[] jpeg = [.. Jpeg, 1, 2, 3];

        var response = await client.PostAsync("/api/photos", Body(jpeg), _ct);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var photo = await response.Content.ReadFromJsonAsync<Photo>(_ct);
        Assert.Matches(@"^\d{8}-\d{6}-[0-9a-f]{32}\.jpg$", photo!.Name);
        Assert.Contains(photo.Name, photo.Url);
        Assert.Equal(jpeg, api.Photos.Added[photo.Name]);
    }

    [Theory]
    [InlineData(new byte[0])]
    [InlineData(new byte[] { 0x89, 0x50, 0x4E, 0x47 })]
    public async Task Post_NotAJpeg_Returns400PhotoInvalid(byte[] body)
    {
        var client = await MemberAsync(name: "Andreas Kahlke");

        var response = await client.PostAsync("/api/photos", Body(body), _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("photo_invalid", await ProblemCodeAsync(response));
    }

    [Theory]
    [InlineData(AddPhoto.MaxBytes, HttpStatusCode.Created)]
    [InlineData(AddPhoto.MaxBytes + 1, HttpStatusCode.RequestEntityTooLarge)]
    public async Task Post_AcceptsUpTo5Mb(int size, HttpStatusCode expected)
    {
        var client = await MemberAsync(name: "Andreas Kahlke");
        var body = new byte[size];
        Jpeg.CopyTo(body, 0);

        var response = await client.PostAsync("/api/photos", Body(body), _ct);

        Assert.Equal(expected, response.StatusCode);
        if (expected != HttpStatusCode.Created)
        {
            Assert.Equal("photo_too_large", await ProblemCodeAsync(response));
        }
    }

    [Fact]
    public async Task PutSmall_SavesIt_AndReplacesItTheNextTime()
    {
        var client = await MemberAsync(name: "Andreas Kahlke");
        var added = await client.PostAsync("/api/photos", Body(Jpeg), _ct);
        var photo = await added.Content.ReadFromJsonAsync<Photo>(_ct);
        Assert.Null(photo!.SmallUrl);

        await client.PutAsync($"/api/photos/{photo.Name}/small", Body([.. Jpeg, 1]), _ct);
        var response = await client.PutAsync($"/api/photos/{photo.Name}/small", Body([.. Jpeg, 2]), _ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<SmallPhotoResponse>(_ct);
        Assert.Contains(photo.Name, body!.SmallUrl);
        Assert.Equal([.. Jpeg, 2], api.Photos.Small[photo.Name]);
    }

    [Fact]
    public async Task PutSmall_NoSuchPhoto_Returns404()
    {
        var client = await MemberAsync(name: "Andreas Kahlke");

        var response = await client.PutAsync("/api/photos/missing.jpg/small", Body(Jpeg), _ct);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task PutSmall_NotAJpeg_Returns400PhotoInvalid()
    {
        var client = await MemberAsync(name: "Andreas Kahlke");

        var response = await client.PutAsync("/api/photos/a.jpg/small", Body([0x89, 0x50, 0x4E, 0x47]), _ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("photo_invalid", await ProblemCodeAsync(response));
    }

    [Fact]
    public async Task PutSmall_Over300Kb_Returns413PhotoTooLarge()
    {
        var client = await MemberAsync(name: "Andreas Kahlke");
        var body = new byte[SaveSmallPhoto.MaxBytes + 1];
        Jpeg.CopyTo(body, 0);

        var response = await client.PutAsync("/api/photos/a.jpg/small", Body(body), _ct);

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, response.StatusCode);
        Assert.Equal("photo_too_large", await ProblemCodeAsync(response));
    }

    [Fact]
    public async Task PutSmall_MemberWithoutName_Returns403NameRequired()
    {
        var client = await MemberAsync(name: null);

        var response = await client.PutAsync("/api/photos/a.jpg/small", Body(Jpeg), _ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal("name_required", await ProblemCodeAsync(response));
    }

    [Fact]
    public async Task Delete_AnotherMembersPhoto_DeletesIt_AndThenReturns404()
    {
        var added = await (await MemberAsync(name: "Andreas Kahlke")).PostAsync("/api/photos", Body(Jpeg), _ct);
        var photo = await added.Content.ReadFromJsonAsync<Photo>(_ct);
        var client = await MemberAsync(name: "Martin Jensen");

        var first = await client.DeleteAsync($"/api/photos/{photo!.Name}", _ct);
        var second = await client.DeleteAsync($"/api/photos/{photo.Name}", _ct);

        Assert.Equal(HttpStatusCode.NoContent, first.StatusCode);
        Assert.False(api.Photos.Added.ContainsKey(photo.Name));
        Assert.Equal(HttpStatusCode.NotFound, second.StatusCode);
    }

    [Fact]
    public async Task Changes_NoToken_Return401()
    {
        var client = api.CreateClient();

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsync("/api/photos", Body(Jpeg), _ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PutAsync("/api/photos/a.jpg/small", Body(Jpeg), _ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.DeleteAsync("/api/photos/a.jpg", _ct)).StatusCode);
    }

    [Fact]
    public async Task Changes_UserWhoWasNotInvited_Return403NotInvited()
    {
        var id = Guid.NewGuid();
        await api.AddSupabaseUserAsync(id, invited: false);
        var client = api.CreateClient().WithToken(TestTokens.For(id));

        foreach (var response in new[]
        {
            await client.PostAsync("/api/photos", Body(Jpeg), _ct),
            await client.PutAsync("/api/photos/a.jpg/small", Body(Jpeg), _ct),
            await client.DeleteAsync("/api/photos/a.jpg", _ct),
        })
        {
            Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
            Assert.Equal("not_invited", await ProblemCodeAsync(response));
        }
    }

    private static readonly byte[] Jpeg = [0xFF, 0xD8, 0xFF, 0xE0];

    private static ByteArrayContent Body(byte[] bytes) =>
        new(bytes) { Headers = { ContentType = new("image/jpeg") } };

    private async Task<HttpClient> MemberAsync(string? name) => (await api.CreateMemberAsync(name, _ct)).Client;

    private async Task<string?> ProblemCodeAsync(HttpResponseMessage response)
    {
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync(_ct));
        return json.RootElement.GetProperty("code").GetString();
    }
}
