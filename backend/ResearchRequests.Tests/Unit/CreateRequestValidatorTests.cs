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

    // Enum.TryParse would accept every one of these: the numeric forms map to a
    // member's underlying value, and the comma-separated lists are parsed as
    // flag combinations. None of them is a priority a client may send.
    [Theory]
    [InlineData("7")]
    [InlineData("0")]
    [InlineData("-1")]
    [InlineData("Low, High")]
    [InlineData("Low,High")]
    public void Validate_WithNumericOrCombinedPriority_Fails(string priority)
    {
        var command = new CreateRequestCommand
        {
            Title = "Valid title",
            Priority = priority,
            RequesterName = "Jane Doe",
        };

        var result = _validator.Validate(command);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == nameof(CreateRequestCommand.Priority));
    }

    [Theory]
    [InlineData("Low")]
    [InlineData("medium")]
    [InlineData("HIGH")]
    [InlineData(" High ")]
    public void Validate_WithDeclaredPriorityName_Succeeds(string priority)
    {
        var command = new CreateRequestCommand
        {
            Title = "Valid title",
            Priority = priority,
            RequesterName = "Jane Doe",
        };

        var result = _validator.Validate(command);

        result.IsValid.Should().BeTrue();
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
