using FluentValidation;
using ResearchRequests.Application.Common;
using ResearchRequests.Application.Requests.Commands;
using ResearchRequests.Domain.Enums;

namespace ResearchRequests.Application.Requests.Validators;

public class CreateRequestValidator : AbstractValidator<CreateRequestCommand>
{
    public CreateRequestValidator()
    {
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Title is required.")
            .MaximumLength(200).WithMessage("Title must be 200 characters or fewer.");

        RuleFor(x => x.Description)
            .MaximumLength(2000).WithMessage("Description must be 2000 characters or fewer.");

        RuleFor(x => x.Priority)
            .NotEmpty().WithMessage("Priority is required.")
            .Must(BeAValidPriority)
            .WithMessage($"Priority must be one of: {EnumParsing.AllowedValues<Priority>()}.");

        RuleFor(x => x.RequesterName)
            .NotEmpty().WithMessage("Requester name is required.")
            .MaximumLength(100).WithMessage("Requester name must be 100 characters or fewer.");
    }

    private static bool BeAValidPriority(string value) => EnumParsing.TryParseName<Priority>(value, out _);
}
