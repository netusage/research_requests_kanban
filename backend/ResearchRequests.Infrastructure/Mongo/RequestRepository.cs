using MongoDB.Bson;
using MongoDB.Driver;
using ResearchRequests.Application.Common;
using ResearchRequests.Domain;
using ResearchRequests.Domain.Enums;
using ResearchRequests.Infrastructure.Mongo.Documents;

namespace ResearchRequests.Infrastructure.Mongo;

public class RequestRepository(MongoContext context) : IRequestRepository
{
    public async Task<Request> CreateAsync(Request request)
    {
        var document = ToDocument(request);
        document.Id = ObjectId.GenerateNewId().ToString();

        await context.Requests.InsertOneAsync(document);
        return ToDomain(document);
    }

    public async Task<IReadOnlyList<Request>> ListAsync(RequestStatus? status, Priority? priority, string sortDir)
    {
        var filterBuilder = Builders<RequestDocument>.Filter;
        var filter = filterBuilder.Empty;

        if (status is not null)
        {
            filter &= filterBuilder.Eq(r => r.Status, status.Value);
        }

        if (priority is not null)
        {
            filter &= filterBuilder.Eq(r => r.Priority, priority.Value);
        }

        var sort = sortDir.Equals("asc", StringComparison.OrdinalIgnoreCase)
            ? Builders<RequestDocument>.Sort.Ascending(r => r.CreatedAt)
            : Builders<RequestDocument>.Sort.Descending(r => r.CreatedAt);

        var documents = await context.Requests.Find(filter).Sort(sort).ToListAsync();
        return documents.Select(ToDomain).ToList();
    }

    public async Task<Request?> GetByIdAsync(string id)
    {
        if (!ObjectId.TryParse(id, out _))
        {
            return null;
        }

        var document = await context.Requests.Find(r => r.Id == id).FirstOrDefaultAsync();
        return document is null ? null : ToDomain(document);
    }

    public async Task ReplaceAsync(Request request)
    {
        var document = ToDocument(request);
        await context.Requests.ReplaceOneAsync(r => r.Id == request.Id, document);
    }

    private static RequestDocument ToDocument(Request request) => new()
    {
        Id = request.Id,
        Title = request.Title,
        Description = request.Description,
        Priority = request.Priority,
        Status = request.Status,
        RequesterName = request.RequesterName,
        AssigneeId = request.AssigneeId,
        Comments = request.Comments.Select(c => new CommentDocument
        {
            Id = c.Id,
            AuthorId = c.AuthorId,
            Text = c.Text,
            CreatedAt = c.CreatedAt,
        }).ToList(),
        CreatedAt = request.CreatedAt,
        UpdatedAt = request.UpdatedAt,
    };

    private static Request ToDomain(RequestDocument document) => new()
    {
        Id = document.Id,
        Title = document.Title,
        Description = document.Description,
        Priority = document.Priority,
        Status = document.Status,
        RequesterName = document.RequesterName,
        AssigneeId = document.AssigneeId,
        Comments = document.Comments.Select(c => new Comment
        {
            Id = c.Id,
            AuthorId = c.AuthorId,
            Text = c.Text,
            CreatedAt = c.CreatedAt,
        }).ToList(),
        CreatedAt = document.CreatedAt,
        UpdatedAt = document.UpdatedAt,
    };
}
