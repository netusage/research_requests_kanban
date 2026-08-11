using ResearchRequests.Infrastructure.Mongo.Documents;

namespace ResearchRequests.Infrastructure.Mongo;

// Seeds the fixed team roster on first run. No admin UI/API manages this in
// v1 — see docs/DESIGN_SPEC.md §3 on why TeamMember isn't API-managed yet.
public static class MongoSeeder
{
    private static readonly string[] DefaultTeamMembers =
    [
        "Alex Kim",
        "Jordan Lee",
        "Sam Patel",
        "Taylor Nguyen",
    ];

    public static async Task SeedAsync(MongoContext context)
    {
        var existingCount = await context.TeamMembers.EstimatedDocumentCountAsync();
        if (existingCount > 0)
        {
            return;
        }

        var documents = DefaultTeamMembers.Select(name => new TeamMemberDocument
        {
            Id = MongoDB.Bson.ObjectId.GenerateNewId().ToString(),
            Name = name,
            Active = true,
        });

        await context.TeamMembers.InsertManyAsync(documents);
    }
}
