using ResearchRequests.Application.Common;
using ResearchRequests.Domain;

namespace ResearchRequests.Application.TeamMembers;

public class TeamMemberService(ITeamMemberRepository repository)
{
    public Task<IReadOnlyList<TeamMember>> ListAsync(bool includeInactive) => repository.ListAsync(includeInactive);
}
