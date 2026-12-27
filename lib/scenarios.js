import { ObjectId } from "mongodb";
import { getDatabase } from "./mongodb";

const collectionName = "scenarios";

export async function saveScenario(scenario) {
  const db = await getDatabase();
  const document = {
    ...scenario,
    createdAt: new Date(),
  };
  const result = await db.collection(collectionName).insertOne(document);
  return { ...document, id: result.insertedId.toString() };
}

export async function listScenarios() {
  const db = await getDatabase();
  const documents = await db.collection(collectionName)
    .find({}, { projection: { workload: 1, recommendation: 1, createdAt: 1, costs: 1 } })
    .sort({ createdAt: -1 })
    .toArray();

  return documents.map(toPublicScenario);
}

export async function findScenario(id) {
  if (!ObjectId.isValid(id)) return null;

  const db = await getDatabase();
  const document = await db.collection(collectionName).findOne({ _id: new ObjectId(id) });
  return document ? toPublicScenario(document) : null;
}

function toPublicScenario(document) {
  return {
    id: document._id.toString(),
    name: document.workload.name,
    workload: document.workload,
    recommendation: document.recommendation,
    costs: document.costs,
    createdAt: document.createdAt.toISOString(),
  };
}
