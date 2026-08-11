namespace ResearchRequests.Application.Common;

// Enum.TryParse also accepts numeric strings ("7") and comma-separated lists
// ("Low, High"), both of which would pass validation and store a value that is
// not a declared member. Only exact member names are accepted here.
public static class EnumParsing
{
    public static bool TryParseName<TEnum>(string? value, out TEnum result) where TEnum : struct, Enum
    {
        result = default;

        if (string.IsNullOrWhiteSpace(value))
        {
            return false;
        }

        var candidate = value.Trim();
        foreach (var name in Enum.GetNames<TEnum>())
        {
            if (string.Equals(name, candidate, StringComparison.OrdinalIgnoreCase))
            {
                result = Enum.Parse<TEnum>(name);
                return true;
            }
        }

        return false;
    }

    public static TEnum ParseName<TEnum>(string value) where TEnum : struct, Enum
        => TryParseName<TEnum>(value, out var parsed)
            ? parsed
            : throw new ArgumentException($"'{value}' is not a valid {typeof(TEnum).Name}.", nameof(value));

    public static string AllowedValues<TEnum>() where TEnum : struct, Enum
        => string.Join(", ", Enum.GetNames<TEnum>());
}
