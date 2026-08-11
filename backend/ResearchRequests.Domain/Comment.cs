namespace ResearchRequests.Domain;

// Embedded in a Request, never persisted independently — see docs/DESIGN_SPEC.md §3.
public class Comment
{
    public string Id { get; set; } = string.Empty;
    public string AuthorId { get; set; } = string.Empty;
    public string Text { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
