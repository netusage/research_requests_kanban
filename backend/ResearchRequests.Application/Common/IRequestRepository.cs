using ResearchRequests.Domain;
using ResearchRequests.Domain.Enums;

namespace ResearchRequests.Application.Common;

public interface IRequestRepository
{
    Task<Request> CreateAsync(Request request);

    Task<IReadOnlyList<Request>> ListAsync(RequestStatus? status, Priority? priority, string sortDir);

    Task<Request?> GetByIdAsync(string id);

    // Full-document replace. Simple last-write-wins semantics — no optimistic
    // concurrency check in v1, see docs/DESIGN_SPEC.md §12.
    Task ReplaceAsync(Request request);
}
