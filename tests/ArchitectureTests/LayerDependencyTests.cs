using ArchUnitNET.Domain;
using ArchUnitNET.Fluent;
using ArchUnitNET.Loader;
using LogeHub.Application.Members;
using LogeHub.Domain.Members;
using LogeHub.Infrastructure.Persistence;
using static ArchUnitNET.Fluent.ArchRuleDefinition;
using Assembly = System.Reflection.Assembly;

namespace LogeHub.ArchitectureTests;

/// <summary>
/// Guards the layer rules from AGENTS.md section 5. Never weaken or delete these to make a change pass.
/// </summary>
public sealed class LayerDependencyTests
{
    private static readonly Assembly DomainAssembly = typeof(Member).Assembly;
    private static readonly Assembly ApplicationAssembly = typeof(MemberService).Assembly;
    private static readonly Assembly InfrastructureAssembly = typeof(LogeHubDbContext).Assembly;
    private static readonly Assembly ApiAssembly = typeof(Program).Assembly;

    private static readonly Architecture Architecture = new ArchLoader()
        .LoadAssemblies(DomainAssembly, ApplicationAssembly, InfrastructureAssembly, ApiAssembly)
        .Build();

    private static readonly IObjectProvider<IType> Domain =
        Types().That().ResideInAssembly(DomainAssembly).As("Domain");

    private static readonly IObjectProvider<IType> Application =
        Types().That().ResideInAssembly(ApplicationAssembly).As("Application");

    private static readonly IObjectProvider<IType> Infrastructure =
        Types().That().ResideInAssembly(InfrastructureAssembly).As("Infrastructure");

    private static readonly IObjectProvider<IType> Api =
        Types().That().ResideInAssembly(ApiAssembly).As("Api");

    [Fact]
    public void Domain_DoesNotDependOnOtherLayers() =>
        AssertNoViolations(Types().That().Are(Domain).Should()
            .NotDependOnAny(Application).AndShould().NotDependOnAny(Infrastructure).AndShould().NotDependOnAny(Api));

    [Fact]
    public void Application_DependsOnlyOnDomain() =>
        AssertNoViolations(Types().That().Are(Application).Should()
            .NotDependOnAny(Infrastructure).AndShould().NotDependOnAny(Api));

    [Fact]
    public void Infrastructure_DoesNotDependOnApi() =>
        AssertNoViolations(Types().That().Are(Infrastructure).Should().NotDependOnAny(Api));

    [Fact]
    public void Endpoints_DoNotUseInfrastructureDirectly() =>
        AssertNoViolations(Types().That().HaveFullNameContaining("LogeHub.Api.Endpoints").Should()
            .NotDependOnAny(Infrastructure));

    [Theory]
    [InlineData("LogeHub.Application")]
    [InlineData("LogeHub.Infrastructure")]
    [InlineData("LogeHub.Api")]
    [InlineData("Microsoft.EntityFrameworkCore")]
    [InlineData("Microsoft.AspNetCore")]
    [InlineData("Npgsql")]
    [InlineData("Microsoft.Extensions")]
    public void Domain_ReferencesNoInfrastructurePackages(string forbiddenPrefix) =>
        AssertNoReference(DomainAssembly, forbiddenPrefix);

    [Theory]
    [InlineData("LogeHub.Infrastructure")]
    [InlineData("LogeHub.Api")]
    [InlineData("Microsoft.EntityFrameworkCore")]
    [InlineData("Microsoft.AspNetCore")]
    [InlineData("Npgsql")]
    public void Application_ReferencesNoInfrastructurePackages(string forbiddenPrefix) =>
        AssertNoReference(ApplicationAssembly, forbiddenPrefix);

    [Theory]
    [InlineData("LogeHub.Api")]
    [InlineData("Microsoft.AspNetCore")]
    public void Infrastructure_ReferencesNoApiPackages(string forbiddenPrefix) =>
        AssertNoReference(InfrastructureAssembly, forbiddenPrefix);

    private static void AssertNoViolations(IArchRule rule)
    {
        var violations = rule.Evaluate(Architecture)
            .Where(result => !result.Passed)
            .Select(result => result.Description)
            .ToList();

        Assert.True(violations.Count == 0, string.Join(Environment.NewLine, violations));
    }

    private static void AssertNoReference(Assembly assembly, string forbiddenPrefix)
    {
        var offending = assembly.GetReferencedAssemblies()
            .Select(reference => reference.Name ?? string.Empty)
            .Where(name => name.StartsWith(forbiddenPrefix, StringComparison.Ordinal))
            .ToList();

        Assert.True(
            offending.Count == 0,
            $"{assembly.GetName().Name} must not reference {forbiddenPrefix}: {string.Join(", ", offending)}");
    }
}
