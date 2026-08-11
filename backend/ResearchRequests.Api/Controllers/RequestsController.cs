using FluentValidation.Results;
using Microsoft.AspNetCore.Mvc;
using ResearchRequests.Api.Dtos;
using ResearchRequests.Application.Common.Exceptions;
using ResearchRequests.Application.Requests;
using ResearchRequests.Application.Requests.Commands;
using ResearchRequests.Domain.Enums;

namespace ResearchRequests.Api.Controllers;

[ApiController]
[Route("api/v1/requests")]
public class RequestsController(RequestService requestService) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<RequestDto>> Create([FromBody] CreateRequestRequestDto body)
    {
        var request = await requestService.CreateAsync(new CreateRequestCommand
        {
            Title = body.Title,
            Description = body.Description,
            Priority = body.Priority,
            RequesterName = body.RequesterName,
        });

        var dto = RequestDto.FromDomain(request);
        return CreatedAtAction(nameof(GetById), new { id = dto.Id }, dto);
    }

    [HttpGet]
    public async Task<ActionResult<RequestListResponseDto>> List(
        [FromQuery] string? status,
        [FromQuery] string? priority,
        [FromQuery] string sortDir = "desc")
    {
        var parsedStatus = ParseOptionalEnum<RequestStatus>(status, "status");
        var parsedPriority = ParseOptionalEnum<Priority>(priority, "priority");

        var requests = await requestService.ListAsync(parsedStatus, parsedPriority, sortDir);
        return Ok(RequestListResponseDto.FromDomain(requests));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RequestDto>> GetById(string id)
    {
        var request = await requestService.GetByIdOrThrowAsync(id);
        return Ok(RequestDto.FromDomain(request));
    }

    [HttpPatch("{id}/status")]
    public async Task<ActionResult<RequestDto>> ChangeStatus(string id, [FromBody] ChangeStatusRequestDto body)
    {
        var request = await requestService.ChangeStatusAsync(id, new ChangeStatusCommand { Status = body.Status });
        return Ok(RequestDto.FromDomain(request));
    }

    [HttpPatch("{id}/assignee")]
    public async Task<ActionResult<RequestDto>> SetAssignee(string id, [FromBody] SetAssigneeRequestDto body)
    {
        var request = await requestService.SetAssigneeAsync(id, body.AssigneeId);
        return Ok(RequestDto.FromDomain(request));
    }

    [HttpPost("{id}/comments")]
    public async Task<ActionResult<RequestDto>> AddComment(string id, [FromBody] AddCommentRequestDto body)
    {
        var request = await requestService.AddCommentAsync(id, new AddCommentCommand
        {
            AuthorId = body.AuthorId,
            Text = body.Text,
        });

        return StatusCode(StatusCodes.Status201Created, RequestDto.FromDomain(request));
    }

    private static TEnum? ParseOptionalEnum<TEnum>(string? value, string fieldName) where TEnum : struct, Enum
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        if (Enum.TryParse<TEnum>(value, ignoreCase: true, out var parsed))
        {
            return parsed;
        }

        var allowedValues = string.Join(", ", Enum.GetNames<TEnum>());
        throw new ValidationException(
            "VALIDATION_ERROR",
            [new ValidationFailure(fieldName, $"{fieldName} must be one of: {allowedValues}.")]);
    }
}
