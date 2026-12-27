import { estimateMonthlyCosts } from "../../../lib/costs";
import { recommendWorkload } from "../../../lib/recommendations";
import { saveScenario, listScenarios } from "../../../lib/scenarios";
import { validateWorkload } from "../../../lib/workload";

export const runtime = "nodejs";

export async function GET() {
  try {
    const scenarios = await listScenarios();
    return Response.json({ scenarios });
  } catch (error) {
    console.error("Could not load scenarios:", error.message);
    return Response.json({ error: "Could not load scenarios. Check the MongoDB connection settings." }, { status: 503 });
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const workload = body?.workload;
  if (!workload || typeof workload !== "object") {
    return Response.json({ error: "Include a workload object in the request body." }, { status: 400 });
  }

  const errors = validateWorkload(workload);
  if (Object.keys(errors).length > 0) {
    return Response.json({ error: "Workload validation failed.", fields: errors }, { status: 400 });
  }

  try {
    const scenario = await saveScenario({
      workload,
      recommendation: recommendWorkload(workload),
      costs: estimateMonthlyCosts(workload),
    });
    return Response.json({ scenario: { ...scenario, createdAt: scenario.createdAt.toISOString() } }, { status: 201 });
  } catch (error) {
    console.error("Could not save scenario:", error.message);
    return Response.json({ error: "Could not save scenario. Check the MongoDB connection settings." }, { status: 503 });
  }
}
