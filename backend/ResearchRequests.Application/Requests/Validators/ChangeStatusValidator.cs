using FluentValidation;
using ResearchRequests.Application.Common;
using ResearchRequests.Application.Requests.Commands;
using ResearchRequests.Domain.Enums;

namespace ResearchRequests.Application.Requests.Validators;

public class ChangeStatusValidator : AbstractValidator<ChangeStatusCommand>
{
    public ChangeStatusValidator()
    {
        RuleFor(x => x.Status)
            .NotEmpty().WithMessage("Status is required.")
            .Must(BeAValidStatus)
            .WithMessage($"Status must be one of: {EnumParsing.AllowedValues<RequestStatus>()}.");
    }

    private static bool BeAValidStatus(string value) => EnumParsing.TryParseName<RequestStatus>(value, out _);
}
