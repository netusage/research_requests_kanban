using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using ResearchRequests.Api.Dtos;

namespace ResearchRequests.Tests.Integration;

[Collection("Mongo")]
public class RequestsApiTests : IDisposable
{
    private readonly ApiFactory _factory;
    private readonly HttpClient _client;

    public RequestsApiTests(MongoTestFixture mongoFixture)
    {
        _factory = new ApiFactory(mongoFixture.ConnectionString);
        _client = _factory.CreateClient();
    }

    [Fact]
    public async Task CreateThenList_FiltersByStatus()
    {
        var createResponse = await _client.PostAsJsonAsync("/api/v1/requests", new
        {
            title = "Clean up dataset X",
            priority = "High",
            requesterName = "Jane Doe",
        });

        createResponse.StatusCode.Should().Be(HttpStatusCode.Created);

        var listResponse = await _client.GetAsync("/api/v1/requests?status=New");
        listResponse.StatusCode.Should().Be(HttpStatusCode.OK);

        var list = await listResponse.Content.ReadFromJsonAsync<RequestListResponseDto>();
        list!.Items.Should().Contain(r => r.Title == "Clean up dataset X" && r.Status == "New");

        var doneOnlyResponse = await _client.GetAsync("/api/v1/requests?status=Done");
        var doneOnly = await doneOnlyResponse.Content.ReadFromJsonAsync<RequestListResponseDto>();
        doneOnly!.Items.Should().NotContain(r => r.Title == "Clean up dataset X");
    }

    [Fact]
    public async Task Create_WithEmptyTitle_Returns400()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/requests", new
        {
            title = "",
            priority = "Low",
            requesterName = "Jane Doe",
        });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    // "7" and "Low, High" are both accepted by Enum.TryParse — the first as an
    // underlying value, the second as a flag combination — and would otherwise
    // be stored as a priority the client never sent.
    [Theory]
    [InlineData("7")]
    [InlineData("0")]
    [InlineData("Low, High")]
    public async Task Create_WithNonMemberPriority_Returns400(string priority)
    {
        var response = await _client.PostAsJsonAsync("/api/v1/requests", new
        {
            title = "Clean up dataset X",
            priority,
            requesterName = "Jane Doe",
        });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        var body = await response.Content.ReadFromJsonAsync<ErrorResponseDto>();
        body!.Error.Code.Should().Be("VALIDATION_ERROR");
    }

    [Fact]
    public async Task List_WithNonMemberPriorityFilter_Returns400()
    {
        var response = await _client.GetAsync("/api/v1/requests?priority=99");

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task ChangeStatus_WithNonMemberStatus_Returns400()
    {
        var createResponse = await _client.PostAsJsonAsync("/api/v1/requests", new
        {
            title = "Numeric status",
            priority = "Low",
            requesterName = "Jane Doe",
        });
        var created = await createResponse.Content.ReadFromJsonAsync<RequestDto>();

        var response = await _client.PatchAsJsonAsync($"/api/v1/requests/{created!.Id}/status", new { status = "5" });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        var body = await response.Content.ReadFromJsonAsync<ErrorResponseDto>();
        body!.Error.Code.Should().Be("VALIDATION_ERROR");
    }

    [Fact]
    public async Task ChangeStatus_DoneToNew_Returns409()
    {
        var createResponse = await _client.PostAsJsonAsync("/api/v1/requests", new
        {
            title = "Reach terminal state",
            priority = "Low",
            requesterName = "Jane Doe",
        });
        var created = await createResponse.Content.ReadFromJsonAsync<RequestDto>();

        var toDone = await _client.PatchAsJsonAsync($"/api/v1/requests/{created!.Id}/status", new { status = "Done" });
        toDone.StatusCode.Should().Be(HttpStatusCode.OK);

        var backToNew = await _client.PatchAsJsonAsync($"/api/v1/requests/{created.Id}/status", new { status = "New" });
        backToNew.StatusCode.Should().Be(HttpStatusCode.Conflict);

        var body = await backToNew.Content.ReadFromJsonAsync<ErrorResponseDto>();
        body!.Error.Code.Should().Be("INVALID_STATUS_TRANSITION");
    }

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }
}
