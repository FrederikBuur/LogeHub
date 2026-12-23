using LogeHub.Api.Shared.Http;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Photos;

/// <summary>Reads a request whose body is a JPEG itself.</summary>
public static class JpegBody
{
    private static readonly byte[] Signature = [0xFF, 0xD8, 0xFF];

    /// <summary>The JPEG, or the problem to answer with when the body is too large or not a JPEG.</summary>
    public static async Task<(byte[]? Jpeg, ProblemHttpResult? Problem)> ReadAsync(
        HttpRequest request, int maxBytes, CancellationToken cancellationToken)
    {
        var jpeg = await ReadUpToAsync(request.Body, maxBytes, cancellationToken);
        if (jpeg is null)
        {
            return (null, ErrorCodes.Problem(StatusCodes.Status413PayloadTooLarge, ErrorCodes.PhotoTooLarge));
        }

        return jpeg.AsSpan().StartsWith(Signature)
            ? (jpeg, null)
            : (null, ErrorCodes.Problem(StatusCodes.Status400BadRequest, ErrorCodes.PhotoInvalid));
    }

    /// <summary>Reads the body, or returns null as soon as it is over the limit.</summary>
    private static async Task<byte[]?> ReadUpToAsync(Stream body, int maxBytes, CancellationToken cancellationToken)
    {
        using var result = new MemoryStream();
        var buffer = new byte[81920];
        int read;
        while ((read = await body.ReadAsync(buffer, cancellationToken)) > 0)
        {
            if (result.Length + read > maxBytes)
            {
                return null;
            }

            result.Write(buffer, 0, read);
        }

        return result.ToArray();
    }
}
