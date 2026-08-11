using FluentAssertions;
using ResearchRequests.Application.Requests.Commands;
using ResearchRequests.Application.Requests.Validators;

namespace ResearchRequests.Tests.Unit;

public class CreateRequestValidatorTests
{
    private readonly CreateRequestValidator _validator = new();

    [Fact]
    public void Validate_WithValidPayload_Succeeds()
    {
        var command = new CreateRequestCommand
        {
            Title = "Need dataset cleaned",
            Description = "Some details",
            Priority = "High",
            RequesterName = "Jane Doe",
        };

        var result = _validator.Validate(command);

        result.IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Validate_WithEmptyOrWhitespaceTitle_Fails(string title)
    {
        var command = new CreateRequestCommand
        {
            Title = title,
            Priority = "Low",
            RequesterName = "Jane Doe",
        };

        var result = _validator.Validate(command);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == nameof(CreateRequestCommand.Title));
    }

    [Fact]
    public void Validate_WithInvalidPriority_Fails()
    {
        var command = new CreateRequestCommand
        {
            Title = "Valid title",
            Priority = "Urgent",
            RequesterName = "Jane Doe",
        };

        var result = _validator.Validate(command);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == nameof(CreateRequestCommand.Priority));
    }

    [Fact]
    public void Validate_WithEmptyRequesterName_Fails()
    {
        var command = new CreateRequestCommand
        {
            Title = "Valid title",
            Priority = "Medium",
            RequesterName = "",
        };

        var result = _validator.Validate(command);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == nameof(CreateRequestCommand.RequesterName));
    }
}
