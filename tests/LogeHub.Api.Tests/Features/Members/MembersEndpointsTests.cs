using System.Net;
using System.Net.Http.Json;
using LogeHub.Api.Features.Members;

namespace LogeHub.Api.Tests.Features.Members;

public sealed class MembersEndpointsTests(ApiFactory api)
{
    private readonly CancellationToken _ct = TestContext.Current.CancellationToken;

    [Fact]
    public async Task Get_ReturnsMembersWithNameSortedByName()
    {
        var (bøyeId, client) = await api.CreateMemberAsync("Frederik Bøye", _ct);
        var (larsenId, _) = await api.CreateMemberAsync("Frederik Larsen", _ct);
        var (withoutNameId, _) = await api.CreateMemberAsync(null, _ct);

        var members = await client.GetFromJsonAsync<List<MemberResponse>>("/api/members", _ct);

        Assert.Contains(new MemberResponse(bøyeId, "Frederik Bøye"), members!);
        Assert.Contains(new MemberResponse(larsenId, "Frederik Larsen"), members!);
        Assert.DoesNotContain(members!, m => m.Id == withoutNameId);
        Assert.True(members!.FindIndex(m => m.Id == bøyeId) < members.FindIndex(m => m.Id == larsenId));
    }

    [Fact]
    public async Task Get_NoToken_Returns401()
    {
        var response = await api.CreateClient().GetAsync("/api/members", _ct);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Get_UserWhoWasNotInvited_Returns403()
    {
        var id = Guid.NewGuid();
        await api.AddSupabaseUserAsync(id, invited: false);

        var response = await api.CreateClient().WithToken(TestTokens.For(id)).GetAsync("/api/members", _ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Get_MemberWithoutName_Returns403()
    {
        var (_, client) = await api.CreateMemberAsync(null, _ct);

        var response = await client.GetAsync("/api/members", _ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }
}
