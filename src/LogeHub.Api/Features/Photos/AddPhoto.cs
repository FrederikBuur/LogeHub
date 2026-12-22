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

    private static readonly byte[] JpegSignature = [0xFF, 0xD8, 0xFF];

    public static async Task<Results<Created<Photo>, ProblemHttpResult>> Handle(
        HttpRequest request,
        IPhotoStorage storage,
        TimeProvider timeProvider,
        CancellationToken cancellationToken)
    {
        var jpeg = await ReadBodyAsync(request.Body, cancellationToken);
        if (jpeg is null)
        {
            return ErrorCodes.Problem(StatusCodes.Status413PayloadTooLarge, ErrorCodes.PhotoTooLarge);
        }

        if (!jpeg.AsSpan().StartsWith(JpegSignature))
        {
            return ErrorCodes.Problem(StatusCodes.Status400BadRequest, ErrorCodes.PhotoInvalid);
        }

        // Named here, so the file name from the member's device is never used and nothing is overwritten.
        var time = timeProvider.GetUtcNow().ToString("yyyyMMdd-HHmmss", CultureInfo.InvariantCulture);
        var name = $"{time}-{Guid.NewGuid():N}.jpg";
        var photo = await storage.AddPhotoAsync(name, jpeg, GetPhotos.UrlLifetime, cancellationToken);

        return TypedResults.Created((string?)null, photo);
    }

    /// <summary>Reads the body, or returns null as soon as it is over the limit.</summary>
    private static async Task<byte[]?> ReadBodyAsync(Stream body, CancellationToken cancellationToken)
    {
        using var result = new MemoryStream();
        var buffer = new byte[81920];
        int read;
        while ((read = await body.ReadAsync(buffer, cancellationToken)) > 0)
        {
            if (result.Length + read > MaxBytes)
            {
                return null;
            }

            result.Write(buffer, 0, read);
        }

        return result.ToArray();
    }
}
