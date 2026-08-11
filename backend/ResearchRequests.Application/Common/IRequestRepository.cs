using ResearchRequests.Domain;
using ResearchRequests.Domain.Enums;

namespace ResearchRequests.Application.Common;

public interface IRequestRepository
{
    Task<Request> CreateAsync(Request request);

    Task<IReadOnlyList<Request>> ListAsync(RequestStatus? status, Priority? priority, string sortDir);

    Task<Request?> GetByIdAsync(string id);

    // Field-scoped writes rather than a full-document replace: a read-modify-write
    // of the whole aggregate silently discards concurrent edits to the fields the
    // caller never touched (e.g. a comment added between the read and the write).
    // Last-write-wins still applies per field — see docs/DESIGN_SPEC.md §12.
    Task UpdateStatusAsync(string id, RequestStatus status, DateTime updatedAt);

    Task UpdateAssigneeAsync(string id, string? assigneeId, DateTime updatedAt);

    Task AppendCommentAsync(string id, Comment comment, DateTime updatedAt);
}
