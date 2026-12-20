namespace LogeHub.Api.Features.Photos;

public sealed record Photo(string Name, string Url);

/// <summary>
/// The photos for the landing page. An interface because it wraps an external service
/// (Supabase Storage) that integration tests replace with a fake.
/// </summary>
public interface IPhotoStorage
{
    /// <summary>All photos at the root of the bucket, sorted by name, with signed URLs.</summary>
    Task<IReadOnlyList<Photo>> GetPhotosAsync(TimeSpan urlLifetime, CancellationToken cancellationToken);
}

/// <summary>
/// Reads the private <c>photos</c> bucket through Supabase Storage's REST API, authenticated with
/// the Supabase secret key. The secret key never leaves the backend; the browser only gets
/// short-lived signed URLs.
/// </summary>
public sealed class SupabasePhotoStorage(HttpClient client, IConfiguration configuration) : IPhotoStorage
{
    public const string Bucket = "photos";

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
            sortBy = new { column = "name", order = "asc" },
        };
        using var listResponse = await SendAsync($"{storageUrl}/object/list/{Bucket}", listRequest, cancellationToken);
        var objects = await listResponse.Content.ReadFromJsonAsync<List<StorageObject>>(cancellationToken) ?? [];

        // Folders have no id; Supabase creates .emptyFolderPlaceholder files when a folder is made in the dashboard.
        var names = objects
            .Where(o => o.Id is not null && !o.Name.StartsWith('.'))
            .Select(o => o.Name)
            .ToList();
        if (names.Count == 0)
        {
            return [];
        }

        var signRequest = new { expiresIn = (int)urlLifetime.TotalSeconds, paths = names };
        using var signResponse = await SendAsync($"{storageUrl}/object/sign/{Bucket}", signRequest, cancellationToken);
        var signed = await signResponse.Content.ReadFromJsonAsync<List<SignedUrl>>(cancellationToken) ?? [];

        // signedURL is relative to /storage/v1, e.g. "/object/sign/photos/a.jpg?token=...".
        return signed
            .Where(s => s.Error is null && s.Path is not null && s.SignedURL is not null)
            .Select(s => new Photo(s.Path!, storageUrl + s.SignedURL))
            .OrderBy(p => p.Name, StringComparer.Ordinal)
            .ToList();
    }

    private string StorageUrl()
    {
        var supabaseUrl = configuration["Supabase:Url"]?.TrimEnd('/')
            ?? throw new InvalidOperationException("Supabase:Url is not configured.");
        return $"{supabaseUrl}/storage/v1";
    }

    private async Task<HttpResponseMessage> SendAsync(string url, object body, CancellationToken cancellationToken)
    {
        var secretKey = configuration["Supabase:SecretKey"];
        if (string.IsNullOrEmpty(secretKey))
        {
            throw new InvalidOperationException("Supabase:SecretKey is not configured.");
        }

        using var request = new HttpRequestMessage(HttpMethod.Post, url) { Content = JsonContent.Create(body) };
        request.Headers.Add("apikey", secretKey);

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
