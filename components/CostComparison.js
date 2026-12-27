function formatRupees(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function CostComparison({ estimates }) {
  return (
    <section className="cost-panel" aria-labelledby="cost-title">
      <div className="section-heading">
        <div>
          <p className="section-step">Monthly estimate</p>
          <h2 id="cost-title">Cost comparison</h2>
        </div>
        <p className="section-note">All amounts are estimates in Indian rupees for a 30-day month.</p>
      </div>
      <div className="table-scroll">
        <table className="cost-table">
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col">Compute</th>
              <th scope="col">Storage</th>
              <th scope="col">Transfer</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {estimates.map((estimate) => (
              <tr key={estimate.model}>
                <th scope="row">{estimate.model}</th>
                <td>{formatRupees(estimate.compute)}</td>
                <td>{formatRupees(estimate.storage)}</td>
                <td>{formatRupees(estimate.transfer)}</td>
                <td className="cost-total">{formatRupees(estimate.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="cost-details">
        {estimates.map((estimate) => (
          <li key={estimate.model}>
            <strong>{estimate.model}:</strong> {estimate.details}
            {estimate.slaBreachHours > 0 && ` · estimated SLA breach hours: ${estimate.slaBreachHours}`}
          </li>
        ))}
      </ul>
    </section>
  );
}
