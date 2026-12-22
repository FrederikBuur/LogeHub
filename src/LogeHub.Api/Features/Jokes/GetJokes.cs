using LogeHub.Api.Shared.Jokes;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Jokes;

/// <summary>All jokes, oldest first. The page groups them by evening.</summary>
public static class GetJokes
{
    public static async Task<Ok<IReadOnlyList<JokeResponse>>> Handle(JokeRepository jokes, CancellationToken cancellationToken)
    {
        var all = await jokes.GetAllAsync(cancellationToken);
        return TypedResults.Ok<IReadOnlyList<JokeResponse>>(all.Select(JokeResponse.For).ToList());
    }
}
