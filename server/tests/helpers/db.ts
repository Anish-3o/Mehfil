import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

// A real MongoDB in memory for tests that need the database. Call useTestDb() at the top
// of a test file: it starts the server once, empties every collection after each test,
// and stops it at the end.

export function useTestDb(): void {
  let server: MongoMemoryServer;

  beforeAll(async () => {
    server = await MongoMemoryServer.create();
    await mongoose.connect(server.getUri());
    // Build unique indexes now, so duplicate-key behaviour matches production.
    await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
  });

  afterEach(async () => {
    const collections = await mongoose.connection.db!.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await server?.stop();
  });
}
