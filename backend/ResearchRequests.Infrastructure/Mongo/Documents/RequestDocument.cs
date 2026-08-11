using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using ResearchRequests.Domain.Enums;

namespace ResearchRequests.Infrastructure.Mongo.Documents;

public class RequestDocument
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    [BsonElement("title")]
    public string Title { get; set; } = string.Empty;

    [BsonElement("description")]
    public string? Description { get; set; }

    [BsonElement("priority")]
    [BsonRepresentation(BsonType.String)]
    public Priority Priority { get; set; }

    [BsonElement("status")]
    [BsonRepresentation(BsonType.String)]
    public RequestStatus Status { get; set; }

    [BsonElement("requesterName")]
    public string RequesterName { get; set; } = string.Empty;

    [BsonElement("assigneeId")]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? AssigneeId { get; set; }

    [BsonElement("comments")]
    public List<CommentDocument> Comments { get; set; } = new();

    [BsonElement("createdAt")]
    public DateTime CreatedAt { get; set; }

    [BsonElement("updatedAt")]
    public DateTime UpdatedAt { get; set; }
}
