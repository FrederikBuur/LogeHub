using System.Globalization;
using LogeHub.Api.Shared.Http;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Photos;

/// <summary>
/// Adds one photo. Any member can add one. The body is the JPEG itself: the web app shrinks photos
/// and saves them as JPEG before sending them.
/// </summary>
public static class AddPhoto
{
    public const int MaxBytes = 5 * 1024 * 1024;

    public static async Task<Results<Created<Photo>, ProblemHttpResult>> Handle(
        HttpRequest request,
        IPhotoStorage storage,
        TimeProvider timeProvider,
        CancellationToken cancellationToken)
    {
        var (jpeg, problem) = await JpegBody.ReadAsync(request, MaxBytes, cancellationToken);
        if (jpeg is null)
        {
            return problem!;
        }

        // Named here, so the file name from the member's device is never used and nothing is overwritten.
        var time = timeProvider.GetUtcNow().ToString("yyyyMMdd-HHmmss", CultureInfo.InvariantCulture);
        var name = $"{time}-{Guid.NewGuid():N}.jpg";
        var photo = await storage.AddPhotoAsync(name, jpeg, GetPhotos.UrlLifetime, cancellationToken);

        return TypedResults.Created((string?)null, photo);
    }
}
