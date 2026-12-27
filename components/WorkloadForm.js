"use client";

import { useState } from "react";
import Link from "next/link";
import CostComparison from "./CostComparison";
import BreakEvenChart from "./BreakEvenChart";
import ElasticitySimulator from "./ElasticitySimulator";
import PrintReport from "./PrintReport";
import { estimateMonthlyCosts } from "../lib/costs";
import { recommendWorkload } from "../lib/recommendations";
import { validateWorkload } from "../lib/workload";

const templates = {
  "college-erp": {
    name: "College ERP",
    users: 2500,
    hourlyRps: [12, 10, 9, 8, 8, 10, 18, 35, 55, 75, 90, 100, 80, 85, 95, 110, 90, 70, 45, 30, 22, 18, 15, 13],
    storageGb: 120,
    dataOutGb: 300,
  },
  "food-delivery": {
    name: "Food delivery",
    users: 12000,
    hourlyRps: [8, 5, 4, 3, 3, 5, 10, 20, 30, 35, 45, 80, 130, 100, 65, 60, 70, 100, 150, 180, 140, 90, 45, 20],
    storageGb: 80,
    dataOutGb: 900,
  },
};

const emptyWorkload = {
  name: "My workload",
  users: "",
  hourlyRps: Array(24).fill("0"),
  storageGb: "0",
  dataOutGb: "0",
  osControlNeeded: false,
  dataMustStayOnCampus: false,
  sharedByOrganisations: false,
};

function numberInputValue(value) {
  return value === "" ? "" : Number(value);
}

export default function WorkloadForm() {
  const [workload, setWorkload] = useState(emptyWorkload);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [recommendation, setRecommendation] = useState(null);
  const [costEstimates, setCostEstimates] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [savedScenarioId, setSavedScenarioId] = useState(null);

  function updateField(field, value) {
    setWorkload((current) => ({ ...current, [field]: value }));
    setSubmitted(false);
    setRecommendation(null);
    setCostEstimates(null);
    setSaveMessage("");
    setSavedScenarioId(null);
  }

  function chooseTemplate(event) {
    const selected = templates[event.target.value];
    if (!selected) return;

    setWorkload((current) => ({
      ...current,
      ...selected,
      hourlyRps: selected.hourlyRps.map(String),
    }));
    setErrors({});
    setSubmitted(false);
    setRecommendation(null);
    setCostEstimates(null);
    setSaveMessage("");
    setSavedScenarioId(null);
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateWorkload(workload);
    setErrors(nextErrors);
    setSubmitted(Object.keys(nextErrors).length === 0);
    setRecommendation(Object.keys(nextErrors).length === 0 ? recommendWorkload(workload) : null);
    setCostEstimates(Object.keys(nextErrors).length === 0 ? estimateMonthlyCosts(workload) : null);
  }

  async function handleSaveScenario() {
    setIsSaving(true);
    setSaveMessage("");
    try {
      const response = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workload }),
      });
      const result = await response.json();
      if (!response.ok) {
        setSaveMessage(result.error || "Could not save this scenario.");
        return;
      }
      setSavedScenarioId(result.scenario.id);
      setSaveMessage("Scenario saved to MongoDB.");
    } catch {
      setSaveMessage("Could not reach the save endpoint. Try again when the app is connected.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="workload-form" onSubmit={handleSubmit} noValidate>
      <section className="form-section" aria-labelledby="workload-details">
        <div className="section-heading">
          <div>
            <p className="section-step">01 · Workload</p>
            <h2 id="workload-details">Workload details</h2>
          </div>
          <label className="template-picker">
            <span>Start from a template</span>
            <select defaultValue="" onChange={chooseTemplate}>
              <option value="">Choose a template</option>
              <option value="college-erp">College ERP</option>
              <option value="food-delivery">Food delivery</option>
            </select>
          </label>
        </div>

        <div className="field-grid">
          <label className="field">
            <span>Workload name</span>
            <input
              value={workload.name}
              onChange={(event) => updateField("name", event.target.value)}
              maxLength={80}
              aria-invalid={Boolean(errors.name)}
            />
            {errors.name && <small className="field-error">{errors.name}</small>}
          </label>
          <label className="field">
            <span>Users</span>
            <input
              type="number"
              min="1"
              step="1"
              value={workload.users}
              onChange={(event) => updateField("users", numberInputValue(event.target.value))}
              aria-invalid={Boolean(errors.users)}
            />
            {errors.users && <small className="field-error">{errors.users}</small>}
          </label>
          <label className="field">
            <span>Storage (GB)</span>
            <input
              type="number"
              min="0"
              step="any"
              value={workload.storageGb}
              onChange={(event) => updateField("storageGb", numberInputValue(event.target.value))}
              aria-invalid={Boolean(errors.storageGb)}
            />
            {errors.storageGb && <small className="field-error">{errors.storageGb}</small>}
          </label>
          <label className="field">
            <span>Data transfer out (GB/month)</span>
            <input
              type="number"
              min="0"
              step="any"
              value={workload.dataOutGb}
              onChange={(event) => updateField("dataOutGb", numberInputValue(event.target.value))}
              aria-invalid={Boolean(errors.dataOutGb)}
            />
            {errors.dataOutGb && <small className="field-error">{errors.dataOutGb}</small>}
          </label>
        </div>
      </section>

      <section className="form-section" aria-labelledby="hourly-traffic">
        <div className="section-heading traffic-heading">
          <div>
            <p className="section-step">02 · Daily traffic</p>
            <h2 id="hourly-traffic">Requests per second by hour</h2>
          </div>
          <p className="section-note">Use the typical request rate for each hour. The curve repeats daily.</p>
        </div>
        <div className="hour-grid">
          {workload.hourlyRps.map((value, hour) => (
            <label className="hour-field" key={hour}>
              <span>{String(hour).padStart(2, "0")}:00</span>
              <input
                type="number"
                min="0"
                step="any"
                value={value}
                onChange={(event) => {
                  const hourlyRps = [...workload.hourlyRps];
                  hourlyRps[hour] = numberInputValue(event.target.value);
                  updateField("hourlyRps", hourlyRps);
                }}
                aria-label={`Requests per second at ${String(hour).padStart(2, "0")}:00`}
              />
            </label>
          ))}
        </div>
        {errors.hourlyRps && <p className="field-error" role="alert">{errors.hourlyRps}</p>}
      </section>

      <section className="form-section" aria-labelledby="constraints">
        <div className="section-heading">
          <div>
            <p className="section-step">03 · Constraints</p>
            <h2 id="constraints">What does your workload require?</h2>
          </div>
        </div>
        <div className="toggle-list">
          <label className="toggle-row">
            <span><strong>OS control needed</strong><small>We need to configure or manage the operating system.</small></span>
            <input type="checkbox" checked={workload.osControlNeeded} onChange={(event) => updateField("osControlNeeded", event.target.checked)} />
          </label>
          <label className="toggle-row">
            <span><strong>Data must stay on campus</strong><small>Workload data must remain within campus facilities.</small></span>
            <input type="checkbox" checked={workload.dataMustStayOnCampus} onChange={(event) => updateField("dataMustStayOnCampus", event.target.checked)} />
          </label>
          <label className="toggle-row">
            <span><strong>Shared by several organisations</strong><small>Multiple organisations use this workload infrastructure.</small></span>
            <input type="checkbox" checked={workload.sharedByOrganisations} onChange={(event) => updateField("sharedByOrganisations", event.target.checked)} />
          </label>
        </div>
      </section>

      <div className="form-actions">
        <button className="primary-button" type="submit">Get recommendation</button>
        <Link className="method-link" href="/how-we-decide">How we decide</Link>
        <Link className="method-link" href="/compare">Compare saved scenarios</Link>
        {submitted && recommendation && (
          <section className="recommendation-result" aria-live="polite" aria-labelledby="recommendation-title">
            <p className="section-step">Your recommendation</p>
            <h2 id="recommendation-title">{recommendation.service.model} · {recommendation.deployment.model}</h2>
            <div className="recommendation-grid">
              <article>
                <h3>Service model: {recommendation.service.model}</h3>
                <p>{recommendation.service.reason}</p>
              </article>
              <article>
                <h3>Deployment model: {recommendation.deployment.model}</h3>
                <p>{recommendation.deployment.reason}</p>
              </article>
            </div>
          </section>
        )}
        {submitted && costEstimates && <CostComparison estimates={costEstimates} />}
        {submitted && <ElasticitySimulator hourlyRps={workload.hourlyRps} />}
        {submitted && costEstimates && <BreakEvenChart workload={workload} estimates={costEstimates} />}
        {submitted && (
          <div className="save-actions">
            <button className="secondary-button" type="button" onClick={handleSaveScenario} disabled={isSaving}>
              {isSaving ? "Saving…" : "Save scenario"}
            </button>
            {savedScenarioId && <Link className="method-link" href={`/scenario/${savedScenarioId}`}>Open saved scenario</Link>}
            {saveMessage && <p className="save-message" role="status">{saveMessage}</p>}
          </div>
        )}
        {submitted && recommendation && costEstimates && (
          <PrintReport workload={workload} recommendation={recommendation} estimates={costEstimates} />
        )}
      </div>
    </form>
  );
}
