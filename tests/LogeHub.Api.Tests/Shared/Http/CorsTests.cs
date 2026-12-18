namespace LogeHub.Api.Tests.Shared.Http;

public sealed class CorsTests(ApiFactory api)
{
    [Fact]
    public async Task Preflight_FromAllowedOrigin_IsAllowed()
    {
        var response = await PreflightAsync(ApiFactory.AllowedOrigin);

        Assert.True(response.Headers.TryGetValues("Access-Control-Allow-Origin", out var origins));
        Assert.Equal([ApiFactory.AllowedOrigin], origins);
    }

    [Fact]
    public async Task Preflight_FromOtherOrigin_IsNotAllowed()
    {
        var response = await PreflightAsync("https://evil.example.test");

        Assert.False(response.Headers.Contains("Access-Control-Allow-Origin"));
    }

    private Task<HttpResponseMessage> PreflightAsync(string origin)
    {
        var request = new HttpRequestMessage(HttpMethod.Options, "/api/me");
        request.Headers.Add("Origin", origin);
        request.Headers.Add("Access-Control-Request-Method", "PUT");
        request.Headers.Add("Access-Control-Request-Headers", "authorization,content-type");
        return api.CreateClient().SendAsync(request, TestContext.Current.CancellationToken);
    }
}
