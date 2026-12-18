namespace LogeHub.Api.Shared.DevInvites;

/// <summary>
/// Development only: invites the emails in <c>DevInvites:Emails</c> (user-secrets) into the local
/// Supabase on startup, so local development uses the same invite flow as production.
/// Users that already exist are skipped, because Supabase would otherwise send the invite again.
/// Invite emails land in the local Supabase mail viewer (Mailpit).
/// </summary>
public sealed class DevInviter(
    IHttpClientFactory httpClientFactory,
    IConfiguration configuration,
    ILogger<DevInviter> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var emails = configuration.GetSection("DevInvites:Emails").Get<string[]>() ?? [];
        if (emails.Length == 0)
        {
            logger.LogInformation("No DevInvites:Emails configured; nobody is invited to local Supabase.");
            return;
        }

        var supabaseUrl = configuration["Supabase:Url"]?.TrimEnd('/');
        var secretKey = configuration["Supabase:SecretKey"];
        if (string.IsNullOrEmpty(supabaseUrl) || string.IsNullOrEmpty(secretKey))
        {
            logger.LogWarning("Supabase:Url or Supabase:SecretKey is missing; skipping dev invites.");
            return;
        }

        var client = httpClientFactory.CreateClient();
        client.BaseAddress = new Uri($"{supabaseUrl}/auth/v1/");
        client.DefaultRequestHeaders.Add("apikey", secretKey);

        try
        {
            var existing = await client.GetFromJsonAsync<UserList>("admin/users?per_page=1000", stoppingToken);
            var existingEmails = (existing?.Users ?? [])
                .Select(u => u.Email)
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            foreach (var email in emails.Where(e => !existingEmails.Contains(e)))
            {
                using var response = await client.PostAsJsonAsync("invite", new { email }, stoppingToken);
                if (response.IsSuccessStatusCode)
                {
                    logger.LogInformation("Invited {Email} to local Supabase. The invite is in Mailpit.", email);
                }
                else
                {
                    var body = await response.Content.ReadAsStringAsync(stoppingToken);
                    logger.LogWarning("Inviting {Email} failed with {StatusCode}: {Body}", email, (int)response.StatusCode, body);
                }
            }
        }
        catch (HttpRequestException ex)
        {
            logger.LogWarning(ex, "Could not reach local Supabase at {Url}. Is it running (npm run supabase:start)?", supabaseUrl);
        }
    }

    private sealed record UserList(IReadOnlyList<User> Users);

    private sealed record User(string? Email);
}
