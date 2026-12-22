using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Photos;

/// <summary>Deletes a photo for good. Any member can delete any photo.</summary>
public static class DeletePhoto
{
    public static async Task<Results<NoContent, NotFound>> Handle(
        string name,
        IPhotoStorage storage,
        CancellationToken cancellationToken) =>
        await storage.DeletePhotoAsync(name, cancellationToken) ? TypedResults.NoContent() : TypedResults.NotFound();
}
