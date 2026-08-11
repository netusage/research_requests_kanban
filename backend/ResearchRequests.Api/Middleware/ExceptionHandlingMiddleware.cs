using System.Net;
using System.Text.Json;
using ResearchRequests.Api.Dtos;
using ApplicationExceptions = ResearchRequests.Application.Common.Exceptions;

namespace ResearchRequests.Api.Middleware;

// Single point that turns exceptions into the error contract from
// docs/DESIGN_SPEC.md §9. Controllers let exceptions bubble rather than
// try/catch individually — see §7 for the reasoning.
public class ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (ApplicationExceptions.ValidationException ex)
        {
            var details = ex.Errors
                .GroupBy(e => e.PropertyName)
                .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());

            await WriteErrorAsync(context, HttpStatusCode.BadRequest, ex.Code, ex.Message, details);
        }
        catch (ApplicationExceptions.NotFoundException ex)
        {
            await WriteErrorAsync(context, HttpStatusCode.NotFound, ex.Code, ex.Message);
        }
        catch (ApplicationExceptions.ConflictException ex)
        {
            await WriteErrorAsync(context, HttpStatusCode.Conflict, ex.Code, ex.Message, ex.Details);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Unhandled exception processing {Method} {Path}", context.Request.Method, context.Request.Path);
            await WriteErrorAsync(context, HttpStatusCode.InternalServerError, "INTERNAL_ERROR", "An unexpected error occurred. Please try again.");
        }
    }

    private static async Task WriteErrorAsync(HttpContext context, HttpStatusCode statusCode, string code, string message, object? details = null)
    {
        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)statusCode;

        var body = new ErrorResponseDto(new ErrorBodyDto(code, message, details));
        await context.Response.WriteAsync(JsonSerializer.Serialize(body, JsonOptions));
    }
}
