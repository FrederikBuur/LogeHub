using System.Net;
using System.Text;
using System.Text.Json;
using LogeHub.Api.Features.Photos;
using Microsoft.Extensions.Configuration;

namespace LogeHub.Api.Tests.Features.Photos;

/// <summary>
/// Tests the Supabase Storage client against responses shaped like Supabase Storage's REST API
/// (as returned by <c>POST /storage/v1/object/list/{bucket}</c> and <c>/object/sign/{bucket}</c>).
/// </summary>
public sealed class SupabasePhotoStorageTests
{
    private const string SecretKey = "sb_secret_test";
    private readonly CancellationToken _ct = TestContext.Current.CancellationToken;

    [Fact]
    public async Task ListsAndSignsPhotos_SkippingFoldersAndPlaceholders()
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
                  { "error": null, "path": "a.png", "signedURL": "/object/sign/photos/a.png?token=a" }
                ]
                """,
            _ => throw new InvalidOperationException($"Unexpected request to {request.RequestUri}"),
        });

        var photos = await CreateStorage(handler).GetPhotosAsync(TimeSpan.FromHours(1), _ct);

        Assert.Equal(
            [
                new Photo("a.png", "http://supabase.test/storage/v1/object/sign/photos/a.png?token=a"),
                new Photo("b.jpg", "http://supabase.test/storage/v1/object/sign/photos/b.jpg?token=b"),
            ],
            photos);

        var sign = handler.Requests.Single(r => r.Path.EndsWith("/sign/photos"));
        Assert.Equal(3600, sign.Body.GetProperty("expiresIn").GetInt32());
        Assert.Equal(["b.jpg", "a.png"], sign.Body.GetProperty("paths").EnumerateArray().Select(p => p.GetString()));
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

    private sealed record RecordedRequest(string Path, string? ApiKey, JsonElement Body);

    private sealed class StubHandler(Func<HttpRequestMessage, string> respond, HttpStatusCode status = HttpStatusCode.OK)
        : HttpMessageHandler
    {
        public List<RecordedRequest> Requests { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var body = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(cancellationToken)).RootElement.Clone();
            var apiKey = request.Headers.TryGetValues("apikey", out var values) ? values.Single() : null;
            Requests.Add(new RecordedRequest(request.RequestUri!.AbsolutePath, apiKey, body));

            return new HttpResponseMessage(status)
            {
                Content = new StringContent(respond(request), Encoding.UTF8, "application/json"),
            };
        }
    }
}
