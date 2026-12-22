using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Jokes;
using LogeHub.Api.Shared.Members;
using LogeHub.Api.Shared.Time;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Jokes;

/// <summary>Updates a joke, also to another evening or event. Any member can edit any joke.</summary>
public static class UpdateJoke
{
    public static async Task<Results<Ok<JokeResponse>, NotFound, ValidationProblem>> Handle(
        Guid id,
        JokeRequest request,
        EveningRepository evenings,
        MemberRepository members,
        JokeRepository jokes,
        TimeProvider timeProvider,
        CancellationToken cancellationToken)
    {
        var joke = await jokes.GetByIdAsync(id, cancellationToken);
        if (joke is null)
        {
            return TypedResults.NotFound();
        }

        var (errors, valid) = await request.ValidateAsync(evenings, members, DanishTime.Today(timeProvider), cancellationToken);
        if (errors is not null)
        {
            return TypedResults.ValidationProblem(errors);
        }

        joke.EveningId = valid!.EveningId;
        joke.Text = valid.Text;
        joke.SaidByMemberId = valid.SaidBy?.Id;
        joke.SaidBy = valid.SaidBy;
        joke.UpdatedAt = timeProvider.GetUtcNow();
        await jokes.SaveAsync(cancellationToken);

        return TypedResults.Ok(JokeResponse.For(joke));
    }
}
