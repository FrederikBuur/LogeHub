using LogeHub.Api.Shared.Http;
using LogeHub.Api.Shared.Members;

namespace LogeHub.Api.Shared.Auth;

/// <summary>
/// Resolves the signed-in Supabase user to a member. Creates the member row on first use,
/// but only for users who were invited; anyone else gets 403 <c>not_invited</c>.
/// If the user's email already has a member (their Supabase user was deleted and the email
/// invited again), that member is linked to the new user instead of creating a duplicate.
/// Runs after authorization, so the user is always authenticated here.
/// </summary>
public sealed class RequireMemberFilter(MemberRepository members, CurrentMember currentMember) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var user = context.HttpContext.User;
        var cancellationToken = context.HttpContext.RequestAborted;

        if (!Guid.TryParse(user.FindFirst("sub")?.Value, out var userId))
        {
            return TypedResults.Unauthorized();
        }

        var member = await members.GetByUserIdAsync(userId, cancellationToken);
        if (member is null)
        {
            var email = user.FindFirst("email")?.Value;
            if (string.IsNullOrEmpty(email) || !await members.WasInvitedAsync(userId, cancellationToken))
            {
                return ErrorCodes.Problem(StatusCodes.Status403Forbidden, ErrorCodes.NotInvited);
            }

            member = await members.GetByEmailAsync(email, cancellationToken);
            if (member is null)
            {
                member = await members.AddAsync(userId, email, cancellationToken);
            }
            else
            {
                await members.RelinkAsync(member, userId, cancellationToken);
            }
        }

        currentMember.Member = member;
        return await next(context);
    }
}

/// <summary>Returns 403 <c>name_required</c> until the member has entered their name.</summary>
public sealed class RequireNameFilter(CurrentMember currentMember) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        if (currentMember.Member.Name is null)
        {
            return ErrorCodes.Problem(StatusCodes.Status403Forbidden, ErrorCodes.NameRequired);
        }

        return await next(context);
    }
}

public static class MemberEndpointExtensions
{
    /// <summary>Requires a signed-in, invited member (401 / 403 otherwise).</summary>
    public static RouteGroupBuilder RequireMember(this RouteGroupBuilder group)
    {
        group.RequireAuthorization();
        group.AddEndpointFilter<RequireMemberFilter>();
        return group;
    }

    /// <summary>Requires a member who has entered a name. Use after <see cref="RequireMember"/>.</summary>
    public static RouteGroupBuilder RequireName(this RouteGroupBuilder group)
    {
        group.AddEndpointFilter<RequireNameFilter>();
        return group;
    }
}
