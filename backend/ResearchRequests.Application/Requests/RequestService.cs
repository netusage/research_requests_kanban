using FluentValidation;
using FluentValidation.Results;
using ResearchRequests.Application.Common;
using ResearchRequests.Application.Common.Exceptions;
using ResearchRequests.Application.Requests.Commands;
using ResearchRequests.Domain;
using ResearchRequests.Domain.Enums;
using ValidationException = ResearchRequests.Application.Common.Exceptions.ValidationException;

namespace ResearchRequests.Application.Requests;

public class RequestService(
    IRequestRepository requestRepository,
    ITeamMemberRepository teamMemberRepository,
    IValidator<CreateRequestCommand> createValidator,
    IValidator<ChangeStatusCommand> changeStatusValidator,
    IValidator<AddCommentCommand> addCommentValidator)
{
    public async Task<Request> CreateAsync(CreateRequestCommand command)
    {
        await ValidateOrThrowAsync(createValidator, command);

        var now = DateTime.UtcNow;
        var request = new Request
        {
            Title = command.Title.Trim(),
            Description = command.Description?.Trim(),
            Priority = EnumParsing.ParseName<Priority>(command.Priority),
            Status = RequestStatus.New,
            RequesterName = command.RequesterName.Trim(),
            CreatedAt = now,
            UpdatedAt = now,
        };

        return await requestRepository.CreateAsync(request);
    }

    public Task<IReadOnlyList<Request>> ListAsync(RequestStatus? status, Priority? priority, string sortDir)
        => requestRepository.ListAsync(status, priority, sortDir);

    public async Task<Request> GetByIdOrThrowAsync(string id)
    {
        var request = await requestRepository.GetByIdAsync(id);
        if (request is null)
        {
            throw new NotFoundException("REQUEST_NOT_FOUND", $"No request found with id '{id}'.");
        }

        return request;
    }

    public async Task<Request> ChangeStatusAsync(string id, ChangeStatusCommand command)
    {
        await ValidateOrThrowAsync(changeStatusValidator, command);

        var request = await GetByIdOrThrowAsync(id);
        var newStatus = EnumParsing.ParseName<RequestStatus>(command.Status);

        if (!RequestStatusTransitionRules.IsAllowed(request.Status, newStatus))
        {
            throw new ConflictException(
                "INVALID_STATUS_TRANSITION",
                $"Cannot move a request from {request.Status} to {newStatus}.",
                new { from = request.Status.ToString(), to = newStatus.ToString() });
        }

        var now = DateTime.UtcNow;
        await requestRepository.UpdateStatusAsync(id, newStatus, now);

        request.Status = newStatus;
        request.UpdatedAt = now;
        return request;
    }

    public async Task<Request> SetAssigneeAsync(string id, string? assigneeId)
    {
        var request = await GetByIdOrThrowAsync(id);

        if (assigneeId is not null)
        {
            await EnsureActiveTeamMemberAsync(assigneeId, "assigneeId", "Assignee");
        }

        var now = DateTime.UtcNow;
        await requestRepository.UpdateAssigneeAsync(id, assigneeId, now);

        request.AssigneeId = assigneeId;
        request.UpdatedAt = now;
        return request;
    }

    public async Task<Request> AddCommentAsync(string id, AddCommentCommand command)
    {
        await ValidateOrThrowAsync(addCommentValidator, command);

        var request = await GetByIdOrThrowAsync(id);
        await EnsureActiveTeamMemberAsync(command.AuthorId, "authorId", "Comment author");

        var now = DateTime.UtcNow;
        var comment = new Comment
        {
            Id = Guid.NewGuid().ToString(),
            AuthorId = command.AuthorId,
            Text = command.Text.Trim(),
            CreatedAt = now,
        };

        await requestRepository.AppendCommentAsync(id, comment, now);

        request.Comments.Add(comment);
        request.UpdatedAt = now;
        return request;
    }

    private async Task EnsureActiveTeamMemberAsync(string teamMemberId, string fieldName, string label)
    {
        var member = await teamMemberRepository.GetByIdAsync(teamMemberId);
        if (member is null || !member.Active)
        {
            throw new ValidationException(
                "VALIDATION_ERROR",
                [new ValidationFailure(fieldName, $"{label} must reference an active team member.")]);
        }
    }

    private static async Task ValidateOrThrowAsync<T>(IValidator<T> validator, T command)
    {
        var result = await validator.ValidateAsync(command);
        if (!result.IsValid)
        {
            throw new ValidationException("VALIDATION_ERROR", result.Errors);
        }
    }
}
