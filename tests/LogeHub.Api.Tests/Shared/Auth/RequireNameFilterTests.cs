using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Members;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Tests.Shared.Auth;

/// <summary>
/// The filter is tested directly here; PhotosEndpointsTests covers it through an endpoint.
/// </summary>
public sealed class RequireNameFilterTests
{
    private static readonly object EndpointResult = new();

    [Fact]
    public async Task MemberWithoutName_Returns403NameRequired()
    {
        var result = await InvokeAsync(name: null);

        var problem = Assert.IsType<ProblemHttpResult>(result);
        Assert.Equal(StatusCodes.Status403Forbidden, problem.StatusCode);
        Assert.Equal("name_required", problem.ProblemDetails.Extensions["code"]);
    }

    [Fact]
    public async Task MemberWithName_CallsEndpoint()
    {
        var result = await InvokeAsync(name: "Frederik Bæk");

        Assert.Same(EndpointResult, result);
    }

    private static async Task<object?> InvokeAsync(string? name)
    {
        var currentMember = new CurrentMember
        {
            Member = new Member { Id = Guid.NewGuid(), Name = name, Email = "member@example.test" },
        };
        var filter = new RequireNameFilter(currentMember);
        var context = EndpointFilterInvocationContext.Create(new DefaultHttpContext());

        return await filter.InvokeAsync(context, _ => ValueTask.FromResult<object?>(EndpointResult));
    }
}
