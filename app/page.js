import WorkloadForm from "../components/WorkloadForm";

export default function HomePage() {
  return (
    <main className="page-shell">
      <header className="page-heading">
        <p className="eyebrow">CloudWise · Cloud advisor</p>
        <h1>Describe your workload</h1>
        <p>Enter a typical day so CloudWise can compare service models and costs.</p>
        <a className="top-link" href="/how-we-decide">See how recommendations are made →</a>
      </header>
      <WorkloadForm />
    </main>
  );
}
