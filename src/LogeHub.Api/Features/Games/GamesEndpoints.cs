using LogeHub.Api.Features.Members;
using LogeHub.Api.Shared.Auth;
using LogeHub.Api.Shared.Games;
using LogeHub.Api.Shared.Http;

namespace LogeHub.Api.Features.Games;

public static class GamesEndpoints
{
    public static IEndpointRouteBuilder MapGamesEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/games").RequireMember().RequireName();

        group.MapGet("/", GetGames.Handle);
        group.MapGet("/{id:guid}", GetGame.Handle);
        group.MapPost("/", CreateGame.Handle);
        group.MapPut("/{id:guid}", UpdateGame.Handle);
        group.MapDelete("/{id:guid}", DeleteGame.Handle);

        return app;
    }
}

/// <summary>A game in the list, without its rules.</summary>
public sealed record GameSummaryResponse(Guid Id, string Name, string? Players)
{
    public static GameSummaryResponse For(Game game) => new(game.Id, game.Name, game.Players);
}

/// <summary>A game with its rules, and who last changed it.</summary>
public sealed record GameResponse(Guid Id, string Name, string? Players, string Rules, DateTimeOffset UpdatedAt, MemberResponse UpdatedBy)
{
    public static GameResponse For(Game game) =>
        new(game.Id, game.Name, game.Players, game.Rules, game.UpdatedAt, new MemberResponse(game.UpdatedBy.Id, game.UpdatedBy.Name!));
}

/// <summary>The body of create and update.</summary>
public sealed record GameRequest(string? Name, string? Players, string? Rules)
{
    /// <summary>Checks the fields. Returns the errors per field, or the trimmed values.</summary>
    public (Dictionary<string, string[]>? Errors, ValidGameRequest? Valid) Validate()
    {
        var errors = new Dictionary<string, string[]>();

        var name = Name?.Trim();
        if (string.IsNullOrEmpty(name))
        {
            errors["name"] = [ValidationCodes.Required];
        }
        else if (name.Length > Game.NameMaxLength)
        {
            errors["name"] = [ValidationCodes.MaxLength];
        }

        var players = string.IsNullOrWhiteSpace(Players) ? null : Players.Trim();
        if (players?.Length > Game.PlayersMaxLength)
        {
            errors["players"] = [ValidationCodes.MaxLength];
        }

        // Only the ends are trimmed: the rules keep their line breaks and indentation.
        var rules = Rules?.Trim();
        if (string.IsNullOrEmpty(rules))
        {
            errors["rules"] = [ValidationCodes.Required];
        }
        else if (rules.Length > Game.RulesMaxLength)
        {
            errors["rules"] = [ValidationCodes.MaxLength];
        }

        return errors.Count > 0 ? (errors, null) : (null, new ValidGameRequest(name!, players, rules!));
    }
}

public sealed record ValidGameRequest(string Name, string? Players, string Rules);
