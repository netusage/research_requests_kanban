using FluentAssertions;
using ResearchRequests.Application.Requests;
using ResearchRequests.Domain.Enums;

namespace ResearchRequests.Tests.Unit;

public class RequestStatusTransitionRulesTests
{
    [Theory]
    [InlineData(RequestStatus.New, RequestStatus.InProgress, true)]
    [InlineData(RequestStatus.New, RequestStatus.Done, true)]
    [InlineData(RequestStatus.InProgress, RequestStatus.New, true)]
    [InlineData(RequestStatus.InProgress, RequestStatus.Done, true)]
    [InlineData(RequestStatus.New, RequestStatus.New, false)]
    [InlineData(RequestStatus.InProgress, RequestStatus.InProgress, false)]
    [InlineData(RequestStatus.Done, RequestStatus.Done, false)]
    [InlineData(RequestStatus.Done, RequestStatus.New, false)]
    [InlineData(RequestStatus.Done, RequestStatus.InProgress, false)]
    public void IsAllowed_ReturnsExpectedResult(RequestStatus from, RequestStatus to, bool expected)
    {
        RequestStatusTransitionRules.IsAllowed(from, to).Should().Be(expected);
    }

    [Theory]
    [InlineData(RequestStatus.New)]
    [InlineData(RequestStatus.InProgress)]
    public void IsAllowed_DoneIsNeverReachableBackward(RequestStatus attemptedTarget)
    {
        RequestStatusTransitionRules.IsAllowed(RequestStatus.Done, attemptedTarget).Should().BeFalse();
    }
}
