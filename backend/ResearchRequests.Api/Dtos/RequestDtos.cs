using ResearchRequests.Domain;

namespace ResearchRequests.Api.Dtos;

public record CommentDto(string Id, string AuthorId, string Text, DateTime CreatedAt)
{
    public static CommentDto FromDomain(Comment comment) =>
        new(comment.Id, comment.AuthorId, comment.Text, comment.CreatedAt);
}

public record RequestDto(
    string Id,
    string Title,
    string? Description,
    string Priority,
    string Status,
    string RequesterName,
    string? AssigneeId,
    IReadOnlyList<CommentDto> Comments,
    DateTime CreatedAt,
    DateTime UpdatedAt)
{
    public static RequestDto FromDomain(Request request) => new(
        request.Id,
        request.Title,
        request.Description,
        request.Priority.ToString(),
        request.Status.ToString(),
        request.RequesterName,
        request.AssigneeId,
        request.Comments.Select(CommentDto.FromDomain).ToList(),
        request.CreatedAt,
        request.UpdatedAt);
}

public record RequestListResponseDto(IReadOnlyList<RequestDto> Items)
{
    public static RequestListResponseDto FromDomain(IReadOnlyList<Request> requests) =>
        new(requests.Select(RequestDto.FromDomain).ToList());
}

public record CreateRequestRequestDto(string Title, string? Description, string Priority, string RequesterName);

public record ChangeStatusRequestDto(string Status);

public record SetAssigneeRequestDto(string? AssigneeId);

public record AddCommentRequestDto(string AuthorId, string Text);
