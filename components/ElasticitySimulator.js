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
import { simulateElasticity } from "../lib/elasticity";

function formatRupees(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function ElasticitySimulator({ hourlyRps }) {
  const [model, setModel] = useState("paas");
  const result = useMemo(() => simulateElasticity(hourlyRps, model), [hourlyRps, model]);

  return (
    <section className="elasticity-panel" aria-labelledby="elasticity-title">
      <div className="section-heading">
        <div>
          <p className="section-step">Elasticity simulator</p>
          <h2 id="elasticity-title">Scale with demand</h2>
        </div>
        <label className="template-picker">
          <span>Serving rule</span>
          <select value={model} onChange={(event) => setModel(event.target.value)}>
            <option value="paas">PaaS · next-hour activation, one at a time</option>
            <option value="iaas">IaaS · follow previous hour's need</option>
          </select>
        </label>
      </div>

      <div className="simulator-chart" role="img" aria-label={`${result.model} hourly needed, serving, and fixed peak instances`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={result.chartData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid stroke="#e5eeea" strokeDasharray="3 3" />
            <XAxis dataKey="hour" interval={3} tick={{ fill: "#657775", fontSize: 11 }} />
            <YAxis allowDecimals={false} width={34} tick={{ fill: "#657775", fontSize: 11 }} />
            <Tooltip />
            <Legend />
            <Line type="stepAfter" dataKey="needed" name="Needed" stroke="#176b57" strokeWidth={2.5} dot={false} />
            <Line type="stepAfter" dataKey="serving" name="Serving" stroke="#e0883d" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="fixedPeak" name="Fixed peak provision" stroke="#7c8b99" strokeDasharray="5 4" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="simulator-stats">
        <article className="simulator-stat">
          <span>Fixed-peak waste</span>
          <strong>{result.wastePercent.toFixed(1)}%</strong>
          <small>Unused instance-hours ÷ fixed-peak instance-hours</small>
        </article>
        <article className="simulator-stat">
          <span>Estimated monthly savings</span>
          <strong>{formatRupees(result.moneySaved)}</strong>
          <small>Fixed peak compute cost minus elastic compute cost</small>
        </article>
        <article className="simulator-stat">
          <span>SLA breach hours</span>
          <strong>{result.slaBreachHours}</strong>
          <small>Hours serving instances are below needed instances</small>
        </article>
      </div>
      <p className="simulator-note">
        {result.model} {result.vmSize ? `(${result.vmSize}) ` : ""}costs use the same instance price for fixed and elastic provisioning. The fixed baseline runs the peak count for all 720 hours.
      </p>
    </section>
  );
}
