"use client";

function formatRupees(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function PrintReport({ workload, recommendation, estimates }) {
  const peakRps = Math.max(...workload.hourlyRps.map(Number));
  const averageRps = workload.hourlyRps.reduce((sum, value) => sum + Number(value), 0) / 24;

  return (
    <>
      <div className="report-actions">
        <button className="secondary-button" type="button" onClick={() => window.print()}>
          Print report / Save as PDF
        </button>
      </div>
      <section className="print-report" aria-label="CloudWise report">
        <p className="eyebrow">CloudWise · Workload report</p>
        <h1>{workload.name}</h1>
        <p className="report-date">Generated from the current workload estimate.</p>

        <section className="report-section">
          <h2>Workload profile</h2>
          <div className="report-metrics">
            <p><strong>Users</strong><span>{workload.users}</span></p>
            <p><strong>Peak request rate</strong><span>{peakRps} req/s</span></p>
            <p><strong>Average request rate</strong><span>{averageRps.toFixed(2)} req/s</span></p>
            <p><strong>Storage / data out</strong><span>{workload.storageGb} GB / {workload.dataOutGb} GB per month</span></p>
          </div>
          <p>OS control: {workload.osControlNeeded ? "needed" : "not needed"}; campus data: {workload.dataMustStayOnCampus ? "required" : "not required"}; shared organisations: {workload.sharedByOrganisations ? "yes" : "no"}.</p>
        </section>

        <section className="report-section">
          <h2>Recommendation</h2>
          <h3>{recommendation.service.model} service model</h3>
          <p>{recommendation.service.reason}</p>
          <h3>{recommendation.deployment.model} deployment model</h3>
          <p>{recommendation.deployment.reason}</p>
        </section>

        <section className="report-section">
          <h2>Monthly cost comparison</h2>
          <table className="report-table">
            <thead><tr><th>Model</th><th>Compute</th><th>Storage</th><th>Transfer</th><th>Total</th></tr></thead>
            <tbody>
              {estimates.map((estimate) => (
                <tr key={estimate.model}>
                  <th>{estimate.model}</th>
                  <td>{formatRupees(estimate.compute)}</td>
                  <td>{formatRupees(estimate.storage)}</td>
                  <td>{formatRupees(estimate.transfer)}</td>
                  <td>{formatRupees(estimate.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <p className="report-footnote">Estimates use the rates and assumptions published on the CloudWise “How we decide” page.</p>
      </section>
    </>
  );
}
