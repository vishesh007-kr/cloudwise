import { estimateMonthlyCosts } from "../../../lib/costs";
import { simulateElasticity } from "../../../lib/elasticity";
import { recommendWorkload } from "../../../lib/recommendations";
import { validateWorkload } from "../../../lib/workload";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const workload = body?.workload ?? body;
  if (!workload || typeof workload !== "object" || Array.isArray(workload)) {
    return Response.json({ error: "Request must contain a workload JSON object." }, { status: 400 });
  }

  const errors = validateWorkload(workload);
  if (Object.keys(errors).length > 0) {
    return Response.json({ error: "Workload validation failed.", fields: errors }, { status: 400 });
  }

  const costs = estimateMonthlyCosts(workload);
  return Response.json({
    workload,
    recommendation: recommendWorkload(workload),
    costs,
    elasticity: {
      iaas: simulateElasticity(workload.hourlyRps, "iaas"),
      paas: simulateElasticity(workload.hourlyRps, "paas"),
    },
  });
}
