using System.Net;

namespace LogeHub.Api.Tests.Features.Health;

public sealed class HealthEndpointsTests(ApiFactory api)
{
    [Fact]
    public async Task Get_WithoutToken_Returns200WhenDatabaseAnswers()
    {
        var response = await api.CreateClient().GetAsync("/health", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
