import Link from "next/link";
import { notFound } from "next/navigation";
import CostComparison from "../../../components/CostComparison";
import { findScenario } from "../../../lib/scenarios";

export const runtime = "nodejs";

export default async function ScenarioPage({ params }) {
  const { id } = await params;
  let scenario;

  try {
    scenario = await findScenario(id);
  } catch {
    return (
      <main className="page-shell">
        <h1>Saved scenario unavailable</h1>
        <p>Check the MongoDB connection settings, then try again.</p>
        <Link className="top-link" href="/">Back to workload form</Link>
      </main>
    );
  }

  if (!scenario) notFound();

  return (
    <main className="page-shell">
      <header className="page-heading">
        <p className="eyebrow">CloudWise · Saved scenario</p>
        <h1>{scenario.name}</h1>
        <p>Saved {new Date(scenario.createdAt).toLocaleString("en-IN")}</p>
        <Link className="top-link" href="/compare">Compare saved scenarios</Link>
      </header>

      <section className="saved-summary">
        <h2>Recommendation</h2>
        <div className="recommendation-grid">
          <article><h3>Service: {scenario.recommendation.service.model}</h3><p>{scenario.recommendation.service.reason}</p></article>
          <article><h3>Deployment: {scenario.recommendation.deployment.model}</h3><p>{scenario.recommendation.deployment.reason}</p></article>
        </div>
      </section>

      <section className="saved-summary">
        <h2>Workload</h2>
        <div className="saved-metrics">
          <p><strong>Users</strong><span>{scenario.workload.users}</span></p>
          <p><strong>Peak</strong><span>{Math.max(...scenario.workload.hourlyRps.map(Number))} req/s</span></p>
          <p><strong>Storage</strong><span>{scenario.workload.storageGb} GB</span></p>
          <p><strong>Data out</strong><span>{scenario.workload.dataOutGb} GB/month</span></p>
        </div>
      </section>

      <CostComparison estimates={scenario.costs} />
    </main>
  );
}
