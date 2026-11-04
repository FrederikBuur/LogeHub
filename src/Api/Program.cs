using Azure.Monitor.OpenTelemetry.AspNetCore;
using LogeHub.Api.Auth;
using LogeHub.Api.Endpoints;
using LogeHub.Api.OpenApi;
using LogeHub.Application.Abstractions;
using LogeHub.Application.Members;
using LogeHub.Infrastructure;
using Microsoft.AspNetCore.Authorization;

var builder = WebApplication.CreateBuilder(args);

// Telemetry: only when a connection string is configured (Azure), so local runs send nothing.
if (!string.IsNullOrEmpty(builder.Configuration["APPLICATIONINSIGHTS_CONNECTION_STRING"]))
{
    builder.Services.AddOpenTelemetry().UseAzureMonitor();
}

// Errors: unexpected exceptions and empty error responses become ProblemDetails.
builder.Services.AddProblemDetails();

// Cross-cutting services.
builder.Services.AddHttpContextAccessor();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<ICurrentUser, HttpContextCurrentUser>();

// Application services.
builder.Services.AddScoped<IMemberService, MemberService>();

// Infrastructure.
builder.Services.AddInfrastructure(provider =>
    provider.GetRequiredService<IConfiguration>().GetConnectionString("LogeHub")
    ?? throw new InvalidOperationException("Connection string 'LogeHub' is missing. Set it with dotnet user-secrets."));

// Authentication and authorization: every endpoint requires a valid Supabase token unless marked otherwise.
builder.Services.AddSupabaseAuthentication();
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [])
    .AllowAnyHeader()
    .AllowAnyMethod()));

builder.Services.AddOpenApi(options => options.AddDocumentTransformer<BearerSecuritySchemeTransformer>());

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
    app.UseSwaggerUI(options => options.SwaggerEndpoint("/openapi/v1.json", "LogeHub API"));
}

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

var api = app.MapGroup("/api");
api.MapMeEndpoints();
api.MapMemberEndpoints();

await app.RunAsync();

/// <summary>Entry point, exposed for integration tests.</summary>
public partial class Program;
