using ResearchRequests.Domain;

namespace ResearchRequests.Api.Dtos;

public record TeamMemberDto(string Id, string Name, bool Active)
{
    public static TeamMemberDto FromDomain(TeamMember member) => new(member.Id, member.Name, member.Active);
}

public record TeamMemberListResponseDto(IReadOnlyList<TeamMemberDto> Items)
{
    public static TeamMemberListResponseDto FromDomain(IReadOnlyList<TeamMember> members) =>
        new(members.Select(TeamMemberDto.FromDomain).ToList());
}
