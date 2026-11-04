using LogeHub.Domain.Common;

namespace LogeHub.Application.Members;

public static class MemberErrors
{
    public static readonly Error NotRegistered = Error.Forbidden(
        "Member.NotRegistered",
        "The caller is authenticated but not registered as a member. Call PUT /api/me first.");

    public static readonly Error MissingEmail = Error.Validation(
        "Member.Email.Missing",
        "The access token does not contain an email address.");
}
