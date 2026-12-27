import test from "node:test";
import assert from "node:assert/strict";
import { findCheapestReservedMix, getIaasServingInstances, getNeededInstances, getPaasServingInstances, estimateMonthlyCosts } from "../lib/costs.js";
import { buildBreakEvenSeries } from "../lib/breakEven.js";
import { simulateElasticity } from "../lib/elasticity.js";
import { recommendWorkload } from "../lib/recommendations.js";
import { validateWorkload } from "../lib/workload.js";

function makeWorkload(overrides = {}) {
  return {
    name: "Test workload",
    users: 1,
    hourlyRps: Array(24).fill(0),
    storageGb: 0,
    dataOutGb: 0,
    osControlNeeded: false,
    dataMustStayOnCampus: false,
    sharedByOrganisations: false,
    ...overrides,
  };
}

test("workload validation accepts the complete form and explains missing inputs", () => {
  assert.deepEqual(validateWorkload(makeWorkload()), {});

  const errors = validateWorkload(makeWorkload({ users: 0, hourlyRps: [1, 2] }));
  assert.match(errors.users, /greater than zero/);
  assert.match(errors.hourlyRps, /exactly 24/);
});

test("needed instances applies 70% target utilisation and a one-instance minimum", () => {
  assert.deepEqual(getNeededInstances([0, 70, 71, 140], 100), [1, 1, 2, 2]);
});

test("IaaS and PaaS serving rules use prior-hour need and wrap hour zero", () => {
  const needed = Array(24).fill(1);
  needed[23] = 3;
  needed[0] = 3;
  needed[1] = 3;

  const iaasServing = getIaasServingInstances(needed);
  const paasServing = getPaasServingInstances(needed);

  assert.equal(iaasServing[0], 3);
  assert.equal(paasServing[0], 2);
  assert.equal(paasServing[1], 3);
  assert.equal(paasServing[23], 1);
});

test("PaaS cannot serve a sudden new peak in its first hour", () => {
  const needed = Array(24).fill(1);
  needed[12] = 3;

  const serving = getPaasServingInstances(needed);
  assert.equal(serving[12], 1);
  assert.equal(serving[13], 1);
});

test("zero-traffic monthly totals follow the minimum-one-instance and monthly-rate rules", () => {
  const [iaas, reserved, paas, saas, onPremise] = estimateMonthlyCosts(makeWorkload());

  assert.equal(iaas.total, 2880);
  assert.equal(reserved.total, 1728);
  assert.equal(paas.total, 4320);
  assert.equal(saas.total, 150);
  assert.ok(Math.abs(onPremise.total - 9666.666666666666) < 0.001);
});

test("reserved/on-demand mix picks a reserved instance when it is cheaper", () => {
  const result = findCheapestReservedMix(Array(24).fill(0));
  assert.equal(result.size, "Small");
  assert.equal(result.reservedInstances, 1);
  assert.equal(result.onDemandInstanceHours, 0);
  assert.equal(result.compute, 1728);
});

test("OS control forces IaaS and campus peak ratio selects hybrid cloud", () => {
  const hourlyRps = Array(24).fill(0);
  hourlyRps[12] = 100;
  const result = recommendWorkload(makeWorkload({
    hourlyRps,
    osControlNeeded: true,
    dataMustStayOnCampus: true,
  }));

  assert.equal(result.service.model, "IaaS");
  assert.equal(result.deployment.model, "Hybrid cloud");
});

test("service recommendation chooses cheaper PaaS even when PaaS has SLA breaches", () => {
  const hourlyRps = Array(24).fill(0);
  hourlyRps[12] = 211;
  const result = recommendWorkload(makeWorkload({ users: 100, hourlyRps }));

  assert.equal(result.service.model, "PaaS");
  assert.ok(result.service.monthlyCosts.paas < result.service.monthlyCosts.saas);
  assert.ok(result.service.monthlyCosts.paasSlaBreachHours > 0);
  assert.match(result.service.reason, /Warning:.*demand unmet/);
});

test("service recommendation chooses cheaper SaaS and still warns about PaaS breaches", () => {
  const hourlyRps = Array(24).fill(0);
  hourlyRps[12] = 211;
  const result = recommendWorkload(makeWorkload({ users: 1, hourlyRps }));

  assert.equal(result.service.model, "SaaS");
  assert.ok(result.service.monthlyCosts.saas < result.service.monthlyCosts.paas);
  assert.match(result.service.reason, /Warning:.*demand unmet/);
});

test("elasticity reports savings, peak waste, and breach hours for a sharp PaaS peak", () => {
  const hourlyRps = Array(24).fill(0);
  hourlyRps[12] = 211;
  const result = simulateElasticity(hourlyRps, "paas");

  assert.equal(result.peakProvisionedInstances, 3);
  assert.equal(result.slaBreachHours, 30);
  assert.ok(Math.abs(result.wastePercent - (1 - 26 / 72) * 100) < 0.001);
  assert.equal(result.moneySaved, 8640);
});

test("elasticity returns a clear error for invalid input", () => {
  assert.throws(() => simulateElasticity([1, 2], "paas"), /exactly 24/);
  assert.throws(() => simulateElasticity(Array(24).fill(-1), "paas"), /non-negative/);
});

test("break-even chart finds the first month on-premise cumulative cost is lower", () => {
  const workload = makeWorkload({ users: 800, hourlyRps: Array(24).fill(80) });
  const saas = estimateMonthlyCosts(workload).find((estimate) => estimate.model === "SaaS");
  const result = buildBreakEvenSeries(workload, saas);

  assert.equal(result.data.length, 36);
  assert.equal(result.breakEvenMonth, 3);
  assert.equal(result.servers, 1);
});
