using Testcontainers.MongoDb;

namespace ResearchRequests.Tests.Integration;

// A real MongoDB container (official multi-arch image) shared across the
// collection; each test class gets its own database name within it for
// isolation. Chosen over Mongo2Go, whose bundled Linux mongod binary turned
// out to be x64-only and missing an OpenSSL dependency on this toolchain's
// base image — a real container sidesteps both problems.
public class MongoTestFixture : IAsyncLifetime
{
    private readonly MongoDbContainer _container = new MongoDbBuilder()
        .WithImage("mongo:7")
        .Build();

    public string ConnectionString => _container.GetConnectionString();

    public Task InitializeAsync() => _container.StartAsync();

    public Task DisposeAsync() => _container.DisposeAsync().AsTask();
}

[CollectionDefinition("Mongo")]
public class MongoCollection : ICollectionFixture<MongoTestFixture>;
