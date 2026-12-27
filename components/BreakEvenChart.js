"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { rates } from "../config/rates.js";
import { buildBreakEvenSeries } from "../lib/breakEven.js";

function formatRupees(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatAxis(amount) {
  if (amount >= 1000000) return `₹${(amount / 1000000).toFixed(1)}M`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}k`;
  return `₹${amount}`;
}

export default function BreakEvenChart({ workload, estimates }) {
  const cloudEstimates = estimates.filter((estimate) => estimate.model !== "On-premise");
  const cheapest = cloudEstimates.reduce((best, estimate) => estimate.total < best.total ? estimate : best);
  const [cloudModel, setCloudModel] = useState(cheapest.model);
  const cloudEstimate = cloudEstimates.find((estimate) => estimate.model === cloudModel) || cheapest;
  const result = useMemo(
    () => buildBreakEvenSeries(workload, cloudEstimate, rates.onPremise.amortisationMonths),
    [workload, cloudEstimate],
  );

  return (
    <section className="breakeven-panel" aria-labelledby="breakeven-title">
      <div className="section-heading">
        <div>
          <p className="section-step">36-month outlook</p>
          <h2 id="breakeven-title">On-premise break-even</h2>
        </div>
        <label className="template-picker">
          <span>Compare against</span>
          <select value={cloudModel} onChange={(event) => setCloudModel(event.target.value)}>
            {cloudEstimates.map((estimate) => <option key={estimate.model} value={estimate.model}>{estimate.model}</option>)}
          </select>
        </label>
      </div>
      <div className="simulator-chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={result.data} margin={{ top: 8, right: 18, left: 4, bottom: 4 }}>
            <CartesianGrid stroke="#e5eeea" strokeDasharray="3 3" />
            <XAxis dataKey="month" tickFormatter={(month) => `M${month}`} interval={2} tick={{ fill: "#657775", fontSize: 10 }} />
            <YAxis tickFormatter={formatAxis} width={64} tick={{ fill: "#657775", fontSize: 10 }} />
            <Tooltip formatter={(value) => formatRupees(Number(value))} labelFormatter={(month) => `Month ${month}`} />
            <Legend />
            <Line type="monotone" dataKey="onPremise" name="On-premise cumulative cost" stroke="#176b57" strokeWidth={2.5} dot={false} />
            <Line type="monotone" dataKey="cloud" name={`${cloudModel} cumulative cost`} stroke="#e0883d" strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="breakeven-summary">
        <p><span>Break-even</span><strong>{result.breakEvenMonth ? `Month ${result.breakEvenMonth}` : "Not reached by month 36"}</strong></p>
        <p><span>On-premise at month 36</span><strong>{formatRupees(result.finalOnPremise)}</strong></p>
        <p><span>{cloudModel} at month 36</span><strong>{formatRupees(result.finalCloud)}</strong></p>
      </div>
      <p className="simulator-note">On-premise cumulative cost includes the one-time ₹2,40,000 hardware cost in month 1, plus server running cost each month. Cloud cumulative cost uses the selected monthly estimate.</p>
    </section>
  );
}
