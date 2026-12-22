using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Jokes;
using LogeHub.Api.Shared.Members;
using LogeHub.Api.Shared.Time;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Features.Jokes;

/// <summary>Adds a joke to an evening or event that is today or earlier. Any member can add one.</summary>
public static class CreateJoke
{
    public static async Task<Results<Created<JokeResponse>, ValidationProblem>> Handle(
        JokeRequest request,
        CurrentMember currentMember,
        EveningRepository evenings,
        MemberRepository members,
        JokeRepository jokes,
        TimeProvider timeProvider,
        CancellationToken cancellationToken)
    {
        var (errors, valid) = await request.ValidateAsync(evenings, members, DanishTime.Today(timeProvider), cancellationToken);
        if (errors is not null)
        {
            return TypedResults.ValidationProblem(errors);
        }

        var now = timeProvider.GetUtcNow();
        var joke = new Joke
        {
            Id = Guid.NewGuid(),
            EveningId = valid!.EveningId,
            Text = valid.Text,
            SaidByMemberId = valid.SaidBy?.Id,
            SaidBy = valid.SaidBy,
            CreatedByMemberId = currentMember.Member.Id,
            CreatedAt = now,
            UpdatedAt = now,
        };
        await jokes.AddAsync(joke, cancellationToken);

        return TypedResults.Created($"/api/jokes/{joke.Id}", JokeResponse.For(joke));
    }
}
