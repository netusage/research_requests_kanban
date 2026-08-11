using Microsoft.AspNetCore.Mvc;
using ResearchRequests.Api.Dtos;
using ResearchRequests.Application.TeamMembers;

namespace ResearchRequests.Api.Controllers;

[ApiController]
[Route("api/v1/team-members")]
public class TeamMembersController(TeamMemberService teamMemberService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<TeamMemberListResponseDto>> List([FromQuery] bool includeInactive = false)
    {
        var members = await teamMemberService.ListAsync(includeInactive);
        return Ok(TeamMemberListResponseDto.FromDomain(members));
    }
}
