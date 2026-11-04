using System.Net;
using System.Net.Http.Json;
using LogeHub.Application.Members;
using Microsoft.Extensions.DependencyInjection;

namespace LogeHub.Api.IntegrationTests;

public sealed class MemberEndpointsTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task ListMembers_BeforeRegistering_Returns403()
    {
        using var client = factory.CreateClientFor(Guid.NewGuid());

        var response = await client.GetAsync(new Uri("/api/members", UriKind.Relative), Ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task ListMembers_AfterRegistering_IncludesCaller()
    {
        var userId = Guid.NewGuid();
        using var client = factory.CreateClientFor(userId);
        await client.PutAsJsonAsync("/api/me", new UpdateMeRequest { DisplayName = "Anders" }, Ct);

        var members = await client.GetFromJsonAsync<List<MemberResponse>>("/api/members", Ct);

        Assert.Contains(members!, m => m.Id == userId && m.DisplayName == "Anders");
    }

    [Fact]
    public async Task Register_SetsAuditFields()
    {
        var userId = Guid.NewGuid();
        using var client = factory.CreateClientFor(userId);
        var before = DateTimeOffset.UtcNow.AddSeconds(-5);

        await client.PutAsJsonAsync("/api/me", new UpdateMeRequest(), Ct);

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<Infrastructure.Persistence.LogeHubDbContext>();
        var member = await db.Members.FindAsync([userId], Ct);
        Assert.NotNull(member);
        Assert.Equal(userId, member.CreatedBy);
        Assert.True(member.CreatedAt >= before);
        Assert.Equal(member.CreatedAt, member.UpdatedAt);
    }
}
