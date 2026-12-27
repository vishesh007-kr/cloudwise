import { findScenario } from "../../../../lib/scenarios";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  const { id } = await params;

  try {
    const scenario = await findScenario(id);
    if (!scenario) {
      return Response.json({ error: "Scenario not found." }, { status: 404 });
    }
    return Response.json({ scenario });
  } catch (error) {
    console.error("Could not load scenario:", error.message);
    return Response.json({ error: "Could not load scenario. Check the MongoDB connection settings." }, { status: 503 });
  }
}
