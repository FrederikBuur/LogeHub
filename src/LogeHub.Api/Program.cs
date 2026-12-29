using LogeHub.Api.Features.Evenings;
using LogeHub.Api.Features.GamePlays;
using LogeHub.Api.Features.Games;
using LogeHub.Api.Features.Health;
using LogeHub.Api.Features.Highscores;
using LogeHub.Api.Features.Jokes;
using LogeHub.Api.Features.Me;
using LogeHub.Api.Features.Members;
using LogeHub.Api.Features.Photos;
using LogeHub.Api.Features.Rotation;
using LogeHub.Api.Features.Rsvps;
using LogeHub.Api.Shared.Http;
using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Data;
using LogeHub.Api.Shared.DevInvites;
using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.GamePlays;
using LogeHub.Api.Shared.Games;
using LogeHub.Api.Shared.Highscores;
using LogeHub.Api.Shared.Jokes;
using LogeHub.Api.Shared.Members;
using LogeHub.Api.Shared.Rsvps;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Database")));
builder.Services.AddSupabaseAuthentication();
builder.Services.AddAuthorization();
builder.Services.AddProblemDetails();
builder.Services.AddLogeHubCors(builder.Configuration);
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<CurrentMember>();
builder.Services.AddScoped<MemberRepository>();
builder.Services.AddScoped<EveningRepository>();
builder.Services.AddScoped<GameRepository>();
builder.Services.AddScoped<JokeRepository>();
builder.Services.AddScoped<RsvpRepository>();
builder.Services.AddScoped<HighscoreRepository>();
builder.Services.AddScoped<GamePlayRepository>();
builder.Services.AddHttpClient<IPhotoStorage, SupabasePhotoStorage>();

if (builder.Environment.IsDevelopment())
{
    builder.Services.AddHostedService<DevInviter>();
}

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

await app.MigrateDatabaseAsync();

app.MapHealthEndpoints();
app.MapMeEndpoints();
app.MapPhotosEndpoints();
app.MapMembersEndpoints();
app.MapEveningsEndpoints();
app.MapRotationEndpoints();
app.MapGamesEndpoints();
app.MapJokesEndpoints();
app.MapRsvpsEndpoints();
app.MapHighscoresEndpoints();
app.MapGamePlaysEndpoints();

app.Run();
