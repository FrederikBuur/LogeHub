using System.Net.Http.Headers;

namespace LogeHub.Api.Features.Photos;

/// <param name="SmallUrl">The small version for the grid and the cups, or null when there is none yet.</param>
public sealed record Photo(string Name, string Url, string? SmallUrl = null);

/// <summary>
/// The photos for the home page. An interface because it wraps an external service
/// (Supabase Storage) that integration tests replace with a fake.
/// </summary>
public interface IPhotoStorage
{
    /// <summary>All photos at the root of the bucket, newest first, with signed URLs.</summary>
    Task<IReadOnlyList<Photo>> GetPhotosAsync(TimeSpan urlLifetime, CancellationToken cancellationToken);

    /// <summary>Stores a JPEG at the root of the bucket and returns it with a signed URL.</summary>
    Task<Photo> AddPhotoAsync(string name, byte[] jpeg, TimeSpan urlLifetime, CancellationToken cancellationToken);

    /// <summary>
    /// Stores the small version of a photo, replacing the one that may be there, and returns its signed URL.
    /// Returns null if there is no photo with that name.
    /// </summary>
    Task<string?> SaveSmallPhotoAsync(string name, byte[] jpeg, TimeSpan urlLifetime, CancellationToken cancellationToken);

    /// <summary>Deletes a photo and its small version for good. Returns false if there is no photo with that name.</summary>
    Task<bool> DeletePhotoAsync(string name, CancellationToken cancellationToken);
}

/// <summary>
/// Reads and changes the private <c>photos</c> bucket through Supabase Storage's REST API, authenticated with
/// the Supabase secret key. The secret key never leaves the backend; the browser only gets
/// short-lived signed URLs.
/// </summary>
public sealed class SupabasePhotoStorage(HttpClient client, IConfiguration configuration) : IPhotoStorage
{
    public const string Bucket = "photos";

    /// <summary>The small versions have the names of their photos. Listing the root of the bucket leaves this folder out.</summary>
    private const string SmallFolder = "small/";

    // A bucket of about 50 photos is listed in one call.
    private const int ListLimit = 1000;

    public async Task<IReadOnlyList<Photo>> GetPhotosAsync(TimeSpan urlLifetime, CancellationToken cancellationToken)
    {
        var storageUrl = StorageUrl();

        var listRequest = new
        {
            prefix = "",
            limit = ListLimit,
            offset = 0,
            sortBy = new { column = "created_at", order = "desc" },
        };
        using var listResponse = await SendJsonAsync(HttpMethod.Post, $"{storageUrl}/object/list/{Bucket}", listRequest, cancellationToken);
        var objects = await listResponse.Content.ReadFromJsonAsync<List<StorageObject>>(cancellationToken) ?? [];

        // Folders have no id; Supabase creates .emptyFolderPlaceholder files when a folder is made in the dashboard.
        var names = objects
            .Where(o => o.Id is not null && !o.Name.StartsWith('.'))
            .Select(o => o.Name)
            .ToList();

        // Small versions that do not exist come back without a URL, so there is no need to list them first.
        var urls = await SignAsync([.. names, .. names.Select(name => SmallFolder + name)], urlLifetime, cancellationToken);
        return names
            .Where(urls.ContainsKey)
            .Select(name => new Photo(name, urls[name], urls.GetValueOrDefault(SmallFolder + name)))
            .ToList();
    }

    public async Task<Photo> AddPhotoAsync(string name, byte[] jpeg, TimeSpan urlLifetime, CancellationToken cancellationToken)
    {
        await UploadAsync(Uri.EscapeDataString(name), jpeg, replace: false, cancellationToken);
        var urls = await SignAsync([name], urlLifetime, cancellationToken);
        return new Photo(name, urls[name]);
    }

    public async Task<string?> SaveSmallPhotoAsync(
        string name, byte[] jpeg, TimeSpan urlLifetime, CancellationToken cancellationToken)
    {
        var photo = await SignAsync([name], urlLifetime, cancellationToken);
        if (!photo.ContainsKey(name))
        {
            return null;
        }

        await UploadAsync(SmallFolder + Uri.EscapeDataString(name), jpeg, replace: true, cancellationToken);
        var urls = await SignAsync([SmallFolder + name], urlLifetime, cancellationToken);
        return urls[SmallFolder + name];
    }

    public async Task<bool> DeletePhotoAsync(string name, CancellationToken cancellationToken)
    {
        // Despite the name, "prefixes" are exact file names. Supabase answers with the files it deleted.
        using var response = await SendJsonAsync(
            HttpMethod.Delete, $"{StorageUrl()}/object/{Bucket}", new { prefixes = new[] { name, SmallFolder + name } }, cancellationToken);
        var deleted = await response.Content.ReadFromJsonAsync<List<StorageObject>>(cancellationToken) ?? [];
        return deleted.Any(o => o.Name == name);
    }

    private async Task UploadAsync(string escapedPath, byte[] jpeg, bool replace, CancellationToken cancellationToken)
    {
        var content = new ByteArrayContent(jpeg);
        content.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
        using var response = await SendAsync(
            HttpMethod.Post, $"{StorageUrl()}/object/{Bucket}/{escapedPath}", content, cancellationToken, replace);
    }

    /// <summary>The signed URLs by path. Files that do not exist are left out.</summary>
    private async Task<Dictionary<string, string>> SignAsync(
        IReadOnlyList<string> paths, TimeSpan urlLifetime, CancellationToken cancellationToken)
    {
        if (paths.Count == 0)
        {
            return [];
        }

        var storageUrl = StorageUrl();
        var signRequest = new { expiresIn = (int)urlLifetime.TotalSeconds, paths };
        using var signResponse = await SendJsonAsync(HttpMethod.Post, $"{storageUrl}/object/sign/{Bucket}", signRequest, cancellationToken);
        var signed = await signResponse.Content.ReadFromJsonAsync<List<SignedUrl>>(cancellationToken) ?? [];

        // signedURL is relative to /storage/v1, e.g. "/object/sign/photos/a.jpg?token=...".
        return signed
            .Where(s => s.Error is null && s.Path is not null && s.SignedURL is not null)
            .ToDictionary(s => s.Path!, s => storageUrl + s.SignedURL);
    }

    private string StorageUrl()
    {
        var supabaseUrl = configuration["Supabase:Url"]?.TrimEnd('/')
            ?? throw new InvalidOperationException("Supabase:Url is not configured.");
        return $"{supabaseUrl}/storage/v1";
    }

    private Task<HttpResponseMessage> SendJsonAsync(
        HttpMethod method, string url, object body, CancellationToken cancellationToken) =>
        SendAsync(method, url, JsonContent.Create(body), cancellationToken);

    private async Task<HttpResponseMessage> SendAsync(
        HttpMethod method, string url, HttpContent content, CancellationToken cancellationToken, bool replace = false)
    {
        var secretKey = configuration["Supabase:SecretKey"];
        if (string.IsNullOrEmpty(secretKey))
        {
            throw new InvalidOperationException("Supabase:SecretKey is not configured.");
        }

        using var request = new HttpRequestMessage(method, url) { Content = content };
        request.Headers.Add("apikey", secretKey);
        if (replace)
        {
            request.Headers.Add("x-upsert", "true");
        }

        var response = await client.SendAsync(request, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            var error = await response.Content.ReadAsStringAsync(cancellationToken);
            response.Dispose();
            throw new HttpRequestException(
                $"Supabase Storage returned {(int)response.StatusCode} for {url}: {error}",
                inner: null,
                response.StatusCode);
        }

        return response;
    }

    private sealed record StorageObject(string Name, string? Id);

    private sealed record SignedUrl(string? Path, string? SignedURL, string? Error);
}
