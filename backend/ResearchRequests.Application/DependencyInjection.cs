using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using ResearchRequests.Application.Requests;
using ResearchRequests.Application.Requests.Commands;
using ResearchRequests.Application.Requests.Validators;
using ResearchRequests.Application.TeamMembers;

namespace ResearchRequests.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IValidator<CreateRequestCommand>, CreateRequestValidator>();
        services.AddScoped<IValidator<ChangeStatusCommand>, ChangeStatusValidator>();
        services.AddScoped<IValidator<AddCommentCommand>, AddCommentValidator>();

        services.AddScoped<RequestService>();
        services.AddScoped<TeamMemberService>();

        return services;
    }
}
