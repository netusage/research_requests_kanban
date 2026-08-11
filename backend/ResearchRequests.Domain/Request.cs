using ResearchRequests.Domain.Enums;

namespace ResearchRequests.Domain;

public class Request
{
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public Priority Priority { get; set; }
    public RequestStatus Status { get; set; } = RequestStatus.New;
    public string RequesterName { get; set; } = string.Empty;
    public string? AssigneeId { get; set; }
    public List<Comment> Comments { get; set; } = new();
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
