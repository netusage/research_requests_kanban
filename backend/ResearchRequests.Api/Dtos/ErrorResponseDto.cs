namespace ResearchRequests.Api.Dtos;

// Matches the error contract in docs/DESIGN_SPEC.md §9.
public record ErrorResponseDto(ErrorBodyDto Error);

public record ErrorBodyDto(string Code, string Message, object? Details = null);
