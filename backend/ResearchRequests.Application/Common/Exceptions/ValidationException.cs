using FluentValidation.Results;

namespace ResearchRequests.Application.Common.Exceptions;

public class ValidationException : Exception
{
    public string Code { get; }
    public IReadOnlyList<ValidationFailure> Errors { get; }

    public ValidationException(string code, IEnumerable<ValidationFailure> errors)
        : base("One or more validation errors occurred.")
    {
        Code = code;
        Errors = errors.ToList();
    }
}
