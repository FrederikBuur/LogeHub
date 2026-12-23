using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Photos;

public sealed record SmallPhotoResponse(string SmallUrl);

/// <summary>
/// Saves the small version of a photo, for the grid and the cups. The web app makes it, for new photos and for
/// old ones that have none. Saving it again replaces it, so two members can send the same one.
/// </summary>
public static class SaveSmallPhoto
{
    public const int MaxBytes = 300 * 1024;

    public static async Task<Results<Ok<SmallPhotoResponse>, NotFound, ProblemHttpResult>> Handle(
        string name,
        HttpRequest request,
        IPhotoStorage storage,
        CancellationToken cancellationToken)
    {
        var (jpeg, problem) = await JpegBody.ReadAsync(request, MaxBytes, cancellationToken);
        if (jpeg is null)
        {
            return problem!;
        }

        var smallUrl = await storage.SaveSmallPhotoAsync(name, jpeg, GetPhotos.UrlLifetime, cancellationToken);
        return smallUrl is null ? TypedResults.NotFound() : TypedResults.Ok(new SmallPhotoResponse(smallUrl));
    }
}
