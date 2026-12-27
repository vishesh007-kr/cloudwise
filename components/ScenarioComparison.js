"use client";

import { useState } from "react";

function formatRupees(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

function peakRps(scenario) {
  return Math.max(...scenario.workload.hourlyRps.map(Number));
}

function averageRps(scenario) {
  return scenario.workload.hourlyRps.reduce((sum, value) => sum + Number(value), 0) / 24;
}

export default function ScenarioComparison({ scenarios, loadError = "" }) {
  const [leftId, setLeftId] = useState(scenarios[0]?.id || "");
  const [rightId, setRightId] = useState(scenarios[1]?.id || "");
  const left = scenarios.find((scenario) => scenario.id === leftId);
  const right = scenarios.find((scenario) => scenario.id === rightId);

  if (loadError) {
    return <p className="page-error" role="alert">{loadError}</p>;
  }

  if (scenarios.length < 2) {
    return <p className="empty-state">Save at least two scenarios to compare them here.</p>;
  }

  return (
    <section className="compare-content">
      <div className="scenario-pickers">
        <label className="field">
          <span>Scenario A</span>
          <select value={leftId} onChange={(event) => setLeftId(event.target.value)}>
            {scenarios.map((scenario) => <option key={scenario.id} value={scenario.id}>{scenario.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Scenario B</span>
          <select value={rightId} onChange={(event) => setRightId(event.target.value)}>
            {scenarios.map((scenario) => <option key={scenario.id} value={scenario.id}>{scenario.name}</option>)}
          </select>
        </label>
      </div>

      {leftId === rightId ? (
        <p className="empty-state">Choose two different saved scenarios.</p>
      ) : left && right ? (
        <div className="table-scroll">
          <table className="scenario-table">
            <thead>
              <tr><th scope="col">Measure</th><th scope="col">{left.name}</th><th scope="col">{right.name}</th></tr>
            </thead>
            <tbody>
              <tr><th scope="row">Users</th><td>{left.workload.users}</td><td>{right.workload.users}</td></tr>
              <tr><th scope="row">Peak request rate</th><td>{peakRps(left)} req/s</td><td>{peakRps(right)} req/s</td></tr>
              <tr><th scope="row">Average request rate</th><td>{averageRps(left).toFixed(2)} req/s</td><td>{averageRps(right).toFixed(2)} req/s</td></tr>
              <tr><th scope="row">Storage</th><td>{left.workload.storageGb} GB</td><td>{right.workload.storageGb} GB</td></tr>
              <tr><th scope="row">Data out</th><td>{left.workload.dataOutGb} GB/month</td><td>{right.workload.dataOutGb} GB/month</td></tr>
              <tr><th scope="row">OS control</th><td>{left.workload.osControlNeeded ? "Required" : "Not required"}</td><td>{right.workload.osControlNeeded ? "Required" : "Not required"}</td></tr>
              <tr><th scope="row">Campus data</th><td>{left.workload.dataMustStayOnCampus ? "Required" : "Not required"}</td><td>{right.workload.dataMustStayOnCampus ? "Required" : "Not required"}</td></tr>
              <tr><th scope="row">Shared organisations</th><td>{left.workload.sharedByOrganisations ? "Yes" : "No"}</td><td>{right.workload.sharedByOrganisations ? "Yes" : "No"}</td></tr>
              <tr><th scope="row">Service model</th><td>{left.recommendation.service.model}</td><td>{right.recommendation.service.model}</td></tr>
              <tr><th scope="row">Deployment model</th><td>{left.recommendation.deployment.model}</td><td>{right.recommendation.deployment.model}</td></tr>
              {left.costs.map((leftCost, index) => (
                <tr key={leftCost.model}>
                  <th scope="row">{leftCost.model} monthly cost</th>
                  <td>{formatRupees(leftCost.total)}</td>
                  <td>{formatRupees(right.costs[index].total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
