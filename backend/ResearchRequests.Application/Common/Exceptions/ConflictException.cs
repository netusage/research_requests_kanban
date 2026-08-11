namespace ResearchRequests.Application.Common.Exceptions;

public class ConflictException : Exception
{
    public string Code { get; }
    public object? Details { get; }

    public ConflictException(string code, string message, object? details = null) : base(message)
    {
        Code = code;
        Details = details;
    }
}
