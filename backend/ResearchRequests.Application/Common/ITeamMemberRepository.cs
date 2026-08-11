using ResearchRequests.Domain;

namespace ResearchRequests.Application.Common;

public interface ITeamMemberRepository
{
    Task<IReadOnlyList<TeamMember>> ListAsync(bool includeInactive);

    Task<TeamMember?> GetByIdAsync(string id);
}
