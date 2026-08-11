using FluentValidation;
using ResearchRequests.Application.Requests.Commands;

namespace ResearchRequests.Application.Requests.Validators;

public class AddCommentValidator : AbstractValidator<AddCommentCommand>
{
    public AddCommentValidator()
    {
        RuleFor(x => x.AuthorId)
            .NotEmpty().WithMessage("Comment author is required.");

        RuleFor(x => x.Text)
            .NotEmpty().WithMessage("Comment text is required.")
            .MaximumLength(1000).WithMessage("Comment text must be 1000 characters or fewer.");
    }
}
