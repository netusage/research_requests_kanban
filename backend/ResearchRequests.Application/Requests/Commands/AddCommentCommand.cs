namespace ResearchRequests.Application.Requests.Commands;

public class AddCommentCommand
{
    public string AuthorId { get; init; } = string.Empty;
    public string Text { get; init; } = string.Empty;
}
