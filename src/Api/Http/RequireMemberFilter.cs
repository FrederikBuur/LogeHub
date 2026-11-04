using LogeHub.Application.Members;

namespace LogeHub.Api.Http;

/// <summary>Rejects authenticated callers who haven't registered as members via <c>PUT /api/me</c>.</summary>
public sealed class RequireMemberFilter(IMemberService members) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        ArgumentNullException.ThrowIfNull(context);
        ArgumentNullException.ThrowIfNull(next);

        if (!await members.IsRegisteredAsync(context.HttpContext.RequestAborted))
        {
            return MemberErrors.NotRegistered.ToProblem();
        }

        return await next(context);
    }
}
