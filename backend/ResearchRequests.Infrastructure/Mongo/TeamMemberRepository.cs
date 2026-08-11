using MongoDB.Bson;
using MongoDB.Driver;
using ResearchRequests.Application.Common;
using ResearchRequests.Domain;
using ResearchRequests.Infrastructure.Mongo.Documents;

namespace ResearchRequests.Infrastructure.Mongo;

public class TeamMemberRepository(MongoContext context) : ITeamMemberRepository
{
    public async Task<IReadOnlyList<TeamMember>> ListAsync(bool includeInactive)
    {
        var filter = includeInactive
            ? Builders<TeamMemberDocument>.Filter.Empty
            : Builders<TeamMemberDocument>.Filter.Eq(t => t.Active, true);

        var documents = await context.TeamMembers.Find(filter).SortBy(t => t.Name).ToListAsync();
        return documents.Select(ToDomain).ToList();
    }

    public async Task<TeamMember?> GetByIdAsync(string id)
    {
        if (!ObjectId.TryParse(id, out _))
        {
            return null;
        }

        var document = await context.TeamMembers.Find(t => t.Id == id).FirstOrDefaultAsync();
        return document is null ? null : ToDomain(document);
    }

    private static TeamMember ToDomain(TeamMemberDocument document) => new()
    {
        Id = document.Id,
        Name = document.Name,
        Active = document.Active,
    };
}
