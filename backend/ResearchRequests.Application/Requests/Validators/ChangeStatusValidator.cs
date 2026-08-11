using FluentValidation;
using ResearchRequests.Application.Requests.Commands;
using ResearchRequests.Domain.Enums;

namespace ResearchRequests.Application.Requests.Validators;

public class ChangeStatusValidator : AbstractValidator<ChangeStatusCommand>
{
    public ChangeStatusValidator()
    {
        RuleFor(x => x.Status)
            .NotEmpty().WithMessage("Status is required.")
            .Must(BeAValidStatus).WithMessage("Status must be one of: New, InProgress, Done.");
    }

    private static bool BeAValidStatus(string value) => Enum.TryParse<RequestStatus>(value, ignoreCase: true, out _);
}
