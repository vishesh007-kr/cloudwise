import Link from "next/link";
import ScenarioComparison from "../../components/ScenarioComparison";
import { listScenarios } from "../../lib/scenarios";

export const metadata = {
  title: "Compare scenarios | CloudWise",
};

export const runtime = "nodejs";

export default async function ComparePage() {
  let scenarios = [];
  let loadError = "";

  try {
    scenarios = await listScenarios();
  } catch {
    loadError = "Saved scenarios need a working MongoDB connection. Set MONGODB_URI and try again.";
  }

  return (
    <main className="page-shell">
      <header className="page-heading">
        <p className="eyebrow">CloudWise · Saved work</p>
        <h1>Compare scenarios</h1>
        <p>Choose any two saved workloads to compare their inputs, recommendations, and monthly costs.</p>
        <Link className="top-link" href="/">Back to workload form</Link>
      </header>
      <ScenarioComparison scenarios={scenarios} loadError={loadError} />
    </main>
  );
}
