using FluentAssertions;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using ResearchRequests.Domain;
using ResearchRequests.Domain.Enums;
using ResearchRequests.Infrastructure.Mongo;

namespace ResearchRequests.Tests.Integration;

[Collection("Mongo")]
public class RequestRepositoryTests(MongoTestFixture mongoFixture)
{
    private RequestRepository CreateRepository()
    {
        var options = Options.Create(new MongoOptions
        {
            ConnectionString = mongoFixture.ConnectionString,
            DatabaseName = $"test_{Guid.NewGuid():N}",
        });

        return new RequestRepository(new MongoContext(options));
    }

    // Author and assignee ids are persisted as ObjectIds.
    private static Comment NewComment(string text) => new()
    {
        Id = Guid.NewGuid().ToString(),
        AuthorId = ObjectId.GenerateNewId().ToString(),
        Text = text,
        CreatedAt = DateTime.UtcNow,
    };

    private static Request NewRequest() => new()
    {
        Title = "Clean up dataset X",
        Priority = Priority.High,
        Status = RequestStatus.New,
        RequesterName = "Jane Doe",
        CreatedAt = DateTime.UtcNow,
        UpdatedAt = DateTime.UtcNow,
    };

    // Two coordinators act on the same request from snapshots taken before
    // either wrote. Each write must touch only its own fields — writing a whole
    // stale aggregate back would silently drop the other's change.
    [Fact]
    public async Task ConcurrentCommentAndStatusChange_KeepsBoth()
    {
        var repository = CreateRepository();
        var created = await repository.CreateAsync(NewRequest());

        var snapshotForComment = await repository.GetByIdAsync(created.Id);
        var snapshotForStatus = await repository.GetByIdAsync(created.Id);

        snapshotForComment!.Comments.Should().BeEmpty();
        snapshotForStatus!.Status.Should().Be(RequestStatus.New);

        var comment = NewComment("Starting on this today.");

        await repository.AppendCommentAsync(snapshotForComment.Id, comment, DateTime.UtcNow);
        await repository.UpdateStatusAsync(snapshotForStatus.Id, RequestStatus.InProgress, DateTime.UtcNow);

        var reloaded = await repository.GetByIdAsync(created.Id);

        reloaded!.Comments.Should().ContainSingle(c => c.Text == "Starting on this today.");
        reloaded.Status.Should().Be(RequestStatus.InProgress);
    }

    [Fact]
    public async Task UpdateAssignee_LeavesEveryOtherFieldIntact()
    {
        var repository = CreateRepository();
        var created = await repository.CreateAsync(NewRequest());

        await repository.AppendCommentAsync(created.Id, NewComment("Context for the assignee."), DateTime.UtcNow);

        var updatedAt = DateTime.UtcNow;
        await repository.UpdateAssigneeAsync(created.Id, null, updatedAt);

        var reloaded = await repository.GetByIdAsync(created.Id);

        reloaded!.AssigneeId.Should().BeNull();
        reloaded.Comments.Should().ContainSingle();
        reloaded.Title.Should().Be(created.Title);
        reloaded.Priority.Should().Be(Priority.High);
        reloaded.CreatedAt.Should().BeCloseTo(created.CreatedAt, TimeSpan.FromSeconds(1));
    }
}
