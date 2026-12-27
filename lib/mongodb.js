import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

export async function getDatabase() {
  if (!uri) {
    throw new Error("Set MONGODB_URI in .env.local before using saved scenarios.");
  }

  if (!globalThis.cloudwiseMongoClientPromise) {
    const client = new MongoClient(uri);
    globalThis.cloudwiseMongoClientPromise = client.connect();
  }

  const client = await globalThis.cloudwiseMongoClientPromise;
  return client.db(process.env.MONGODB_DB || "cloudwise");
}
