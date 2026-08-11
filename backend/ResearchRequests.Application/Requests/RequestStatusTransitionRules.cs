using ResearchRequests.Domain.Enums;

namespace ResearchRequests.Application.Requests;

// New <-> InProgress move freely either direction; Done is a one-way
// terminal state reachable from either. Server is the sole enforcement
// point — see docs/DESIGN_SPEC.md §4.
public static class RequestStatusTransitionRules
{
    private static readonly Dictionary<RequestStatus, HashSet<RequestStatus>> AllowedTransitions = new()
    {
        [RequestStatus.New] = [RequestStatus.InProgress, RequestStatus.Done],
        [RequestStatus.InProgress] = [RequestStatus.New, RequestStatus.Done],
        [RequestStatus.Done] = [],
    };

    public static bool IsAllowed(RequestStatus from, RequestStatus to)
    {
        if (from == to)
        {
            return false;
        }

        return AllowedTransitions[from].Contains(to);
    }
}
