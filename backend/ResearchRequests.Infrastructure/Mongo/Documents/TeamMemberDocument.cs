using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace ResearchRequests.Infrastructure.Mongo.Documents;

public class TeamMemberDocument
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    [BsonElement("name")]
    public string Name { get; set; } = string.Empty;

    [BsonElement("active")]
    public bool Active { get; set; } = true;
}
