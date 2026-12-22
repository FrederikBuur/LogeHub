using LogeHub.Api.Shared.Jokes;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Jokes;

/// <summary>Deletes a joke. Any member can delete any joke.</summary>
public static class DeleteJoke
{
    public static async Task<Results<NoContent, NotFound>> Handle(Guid id, JokeRepository jokes, CancellationToken cancellationToken)
    {
        var joke = await jokes.GetByIdAsync(id, cancellationToken);
        if (joke is null)
        {
            return TypedResults.NotFound();
        }

        await jokes.DeleteAsync(joke, cancellationToken);
        return TypedResults.NoContent();
    }
}
