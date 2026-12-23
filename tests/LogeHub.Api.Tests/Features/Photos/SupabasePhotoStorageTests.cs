using System.Net;
using System.Text;
using System.Text.Json;
using LogeHub.Api.Features.Photos;
using Microsoft.Extensions.Configuration;

namespace LogeHub.Api.Tests.Features.Photos;

/// <summary>
/// Tests the Supabase Storage client against responses shaped like Supabase Storage's REST API
/// (list, sign, upload and delete under <c>/storage/v1/object</c>).
/// </summary>
public sealed class SupabasePhotoStorageTests
{
    private const string SecretKey = "sb_secret_test";
    private readonly CancellationToken _ct = TestContext.Current.CancellationToken;

    [Fact]
    public async Task ListsAndSignsPhotosNewestFirst_SkippingFoldersAndPlaceholders()
    {
        var handler = new StubHandler(request => request.RequestUri!.AbsolutePath switch
        {
            "/storage/v1/object/list/photos" => """
                [
                  { "name": ".emptyFolderPlaceholder", "id": "0" },
                  { "name": "b.jpg", "id": "2" },
                  { "name": "a.png", "id": "1" },
                  { "name": "old", "id": null }
                ]
                """,
            "/storage/v1/object/sign/photos" => """
                [
                  { "error": null, "path": "b.jpg", "signedURL": "/object/sign/photos/b.jpg?token=b" },
                  { "error": null, "path": "a.png", "signedURL": "/object/sign/photos/a.png?token=a" },
                  { "error": null, "path": "small/b.jpg", "signedURL": "/object/sign/photos/small/b.jpg?token=sb" },
                  { "error": "Either the object does not exist or you do not have access to it", "path": "small/a.png", "signedURL": null }
                ]
                """,
            _ => throw new InvalidOperationException($"Unexpected request to {request.RequestUri}"),
        });

        var photos = await CreateStorage(handler).GetPhotosAsync(TimeSpan.FromHours(1), _ct);

        Assert.Equal(
            [
                new Photo("b.jpg", "http://supabase.test/storage/v1/object/sign/photos/b.jpg?token=b", "http://supabase.test/storage/v1/object/sign/photos/small/b.jpg?token=sb"),
                new Photo("a.png", "http://supabase.test/storage/v1/object/sign/photos/a.png?token=a"),
            ],
            photos);

        var sortBy = handler.Requests[0].Json.GetProperty("sortBy");
        Assert.Equal("created_at", sortBy.GetProperty("column").GetString());
        Assert.Equal("desc", sortBy.GetProperty("order").GetString());

        var sign = handler.Requests.Single(r => r.Path.EndsWith("/sign/photos"));
        Assert.Equal(3600, sign.Json.GetProperty("expiresIn").GetInt32());
        Assert.Equal(["b.jpg", "a.png", "small/b.jpg", "small/a.png"], sign.Json.GetProperty("paths").EnumerateArray().Select(p => p.GetString()));
        Assert.All(handler.Requests, r => Assert.Equal(SecretKey, r.ApiKey));
    }

    [Fact]
    public async Task EmptyBucket_ReturnsNoPhotosWithoutSigning()
    {
        var handler = new StubHandler(_ => "[]");

        var photos = await CreateStorage(handler).GetPhotosAsync(TimeSpan.FromHours(1), _ct);

        Assert.Empty(photos);
        Assert.Single(handler.Requests);
    }

    [Fact]
    public async Task AddPhoto_UploadsTheJpegAndSignsIt()
    {
        var handler = new StubHandler(request => request.RequestUri!.AbsolutePath switch
        {
            "/storage/v1/object/photos/new.jpg" => """{ "Key": "photos/new.jpg", "Id": "1" }""",
            "/storage/v1/object/sign/photos" => """
                [{ "error": null, "path": "new.jpg", "signedURL": "/object/sign/photos/new.jpg?token=n" }]
                """,
            _ => throw new InvalidOperationException($"Unexpected request to {request.RequestUri}"),
        });
        byte[] jpeg = [0xFF, 0xD8, 0xFF, 0xE0];

        var photo = await CreateStorage(handler).AddPhotoAsync("new.jpg", jpeg, TimeSpan.FromHours(1), _ct);

        Assert.Equal(new Photo("new.jpg", "http://supabase.test/storage/v1/object/sign/photos/new.jpg?token=n"), photo);
        var upload = handler.Requests[0];
        Assert.Equal(HttpMethod.Post, upload.Method);
        Assert.Equal("image/jpeg", upload.ContentType);
        Assert.Equal(jpeg, upload.Body);
        Assert.Equal(SecretKey, upload.ApiKey);
        Assert.False(upload.Upsert);
    }

    [Fact]
    public async Task SaveSmallPhoto_UploadsItInItsOwnFolder_ReplacingTheOld()
    {
        var handler = new StubHandler(request => request.RequestUri!.AbsolutePath switch
        {
            "/storage/v1/object/photos/small/a.jpg" => """{ "Key": "photos/small/a.jpg", "Id": "1" }""",
            "/storage/v1/object/sign/photos" => """
                [
                  { "error": null, "path": "a.jpg", "signedURL": "/object/sign/photos/a.jpg?token=a" },
                  { "error": null, "path": "small/a.jpg", "signedURL": "/object/sign/photos/small/a.jpg?token=s" }
                ]
                """,
            _ => throw new InvalidOperationException($"Unexpected request to {request.RequestUri}"),
        });
        byte[] jpeg = [0xFF, 0xD8, 0xFF, 0xE0];

        var url = await CreateStorage(handler).SaveSmallPhotoAsync("a.jpg", jpeg, TimeSpan.FromHours(1), _ct);

        Assert.Equal("http://supabase.test/storage/v1/object/sign/photos/small/a.jpg?token=s", url);
        var upload = handler.Requests.Single(r => r.Path.EndsWith("/small/a.jpg"));
        Assert.Equal(HttpMethod.Post, upload.Method);
        Assert.Equal(jpeg, upload.Body);
        Assert.True(upload.Upsert);
    }

    [Fact]
    public async Task SaveSmallPhoto_NoSuchPhoto_ReturnsNullWithoutUploading()
    {
        var handler = new StubHandler(_ => """[{ "error": "Either the object does not exist or you do not have access to it", "path": "a.jpg", "signedURL": null }]""");

        var url = await CreateStorage(handler).SaveSmallPhotoAsync("a.jpg", [0xFF], TimeSpan.FromHours(1), _ct);

        Assert.Null(url);
        Assert.Single(handler.Requests);
    }

    [Theory]
    [InlineData("""[{ "name": "a.jpg", "id": "1" }, { "name": "small/a.jpg", "id": "2" }]""", true)]
    [InlineData("""[{ "name": "a.jpg", "id": "1" }]""", true)]
    [InlineData("[]", false)]
    public async Task DeletePhoto_ReturnsWhetherStorageDeletedIt(string storageResponse, bool expected)
    {
        var handler = new StubHandler(_ => storageResponse);

        var deleted = await CreateStorage(handler).DeletePhotoAsync("a.jpg", _ct);

        Assert.Equal(expected, deleted);
        var request = Assert.Single(handler.Requests);
        Assert.Equal(HttpMethod.Delete, request.Method);
        Assert.Equal("/storage/v1/object/photos", request.Path);
        Assert.Equal(["a.jpg", "small/a.jpg"], request.Json.GetProperty("prefixes").EnumerateArray().Select(p => p.GetString()));
    }

    [Fact]
    public async Task ErrorFromStorage_Throws()
    {
        var handler = new StubHandler(_ => """{ "error": "Bucket not found" }""", HttpStatusCode.BadRequest);

        await Assert.ThrowsAsync<HttpRequestException>(
            () => CreateStorage(handler).GetPhotosAsync(TimeSpan.FromHours(1), _ct));
    }

    private static SupabasePhotoStorage CreateStorage(StubHandler handler)
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Supabase:Url"] = "http://supabase.test/",
                ["Supabase:SecretKey"] = SecretKey,
            })
            .Build();
        return new SupabasePhotoStorage(new HttpClient(handler), configuration);
    }

    private sealed record RecordedRequest(HttpMethod Method, string Path, string? ApiKey, string? ContentType, byte[] Body, bool Upsert)
    {
        public JsonElement Json => JsonDocument.Parse(Body).RootElement;
    }

    private sealed class StubHandler(Func<HttpRequestMessage, string> respond, HttpStatusCode status = HttpStatusCode.OK)
        : HttpMessageHandler
    {
        public List<RecordedRequest> Requests { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var body = await request.Content!.ReadAsByteArrayAsync(cancellationToken);
            var apiKey = request.Headers.TryGetValues("apikey", out var values) ? values.Single() : null;
            Requests.Add(new RecordedRequest(
                request.Method, request.RequestUri!.AbsolutePath, apiKey, request.Content.Headers.ContentType?.MediaType, body,
                request.Headers.Contains("x-upsert")));

            return new HttpResponseMessage(status)
            {
                Content = new StringContent(respond(request), Encoding.UTF8, "application/json"),
            };
        }
    }
}
