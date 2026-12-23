using LogeHub.Api.Shared.Auth;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Photos;

public static class PhotosEndpoints
{
    public static IEndpointRouteBuilder MapPhotosEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/photos").RequireMember().RequireName();

        group.MapGet("/", GetPhotos.Handle);
        group.MapPost("/", AddPhoto.Handle);
        group.MapPut("/{name}/small", SaveSmallPhoto.Handle);
        group.MapDelete("/{name}", DeletePhoto.Handle);

        return app;
    }
}

public sealed record PhotosResponse(IReadOnlyList<Photo> Photos);

/// <summary>All photos for the cups and the "Billeder" tab, newest first, with signed URLs the browser loads straight from Supabase.</summary>
public static class GetPhotos
{
    /// <summary>How long a signed URL works. The web app fetches new URLs before they expire.</summary>
    public static readonly TimeSpan UrlLifetime = TimeSpan.FromHours(1);

    public static async Task<Ok<PhotosResponse>> Handle(IPhotoStorage storage, CancellationToken cancellationToken)
    {
        var photos = await storage.GetPhotosAsync(UrlLifetime, cancellationToken);
        return TypedResults.Ok(new PhotosResponse(photos));
    }
}
