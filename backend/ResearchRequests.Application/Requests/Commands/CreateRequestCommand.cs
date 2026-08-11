namespace ResearchRequests.Application.Requests.Commands;

// Priority is a raw string here (not the enum) so an invalid value fails
// through the normal FluentValidation error contract instead of a model
// binding error with a different shape — see docs/DESIGN_SPEC.md §9.
public class CreateRequestCommand
{
    public string Title { get; init; } = string.Empty;
    public string? Description { get; init; }
    public string Priority { get; init; } = string.Empty;
    public string RequesterName { get; init; } = string.Empty;
}
