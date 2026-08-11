using Microsoft.Extensions.Options;
using MongoDB.Driver;
using ResearchRequests.Infrastructure.Mongo.Documents;

namespace ResearchRequests.Infrastructure.Mongo;

public class MongoContext
{
    public IMongoCollection<RequestDocument> Requests { get; }
    public IMongoCollection<TeamMemberDocument> TeamMembers { get; }

    public MongoContext(IOptions<MongoOptions> options)
    {
        var client = new MongoClient(options.Value.ConnectionString);
        var database = client.GetDatabase(options.Value.DatabaseName);

        Requests = database.GetCollection<RequestDocument>("requests");
        TeamMembers = database.GetCollection<TeamMemberDocument>("teamMembers");
    }

    // Called once at startup — see docs/DESIGN_SPEC.md §6 for index rationale.
    public async Task EnsureIndexesAsync()
    {
        var statusPriorityIndex = new CreateIndexModel<RequestDocument>(
            Builders<RequestDocument>.IndexKeys.Ascending(r => r.Status).Ascending(r => r.Priority));

        var createdAtIndex = new CreateIndexModel<RequestDocument>(
            Builders<RequestDocument>.IndexKeys.Descending(r => r.CreatedAt));

        await Requests.Indexes.CreateManyAsync([statusPriorityIndex, createdAtIndex]);

        var nameIndex = new CreateIndexModel<TeamMemberDocument>(
            Builders<TeamMemberDocument>.IndexKeys.Ascending(t => t.Name),
            new CreateIndexOptions { Unique = true });

        await TeamMembers.Indexes.CreateOneAsync(nameIndex);
    }
}
