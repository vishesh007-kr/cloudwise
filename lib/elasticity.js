import { rates } from "../config/rates.js";
import { getIaasServingInstances, getNeededInstances, getPaasServingInstances } from "./costs.js";

export function simulateElasticity(hourlyRps, model = "paas") {
  if (!Array.isArray(hourlyRps) || hourlyRps.length !== 24) {
    throw new Error("Elasticity simulation needs exactly 24 hourly request rates.");
  }

  if (model !== "iaas" && model !== "paas") {
    throw new Error('Choose either "iaas" or "paas" for the elasticity simulation.');
  }

  const numericRps = hourlyRps.map(Number);
  if (numericRps.some((rps) => !Number.isFinite(rps) || rps < 0)) {
    throw new Error("Each hourly request rate must be a non-negative number.");
  }

  const capacity = model === "paas" ? rates.paas.capacityRps : null;

  if (model === "paas") {
    const needed = getNeededInstances(numericRps, capacity);
    const serving = getPaasServingInstances(needed);
    return buildSimulation(needed, serving, rates.paas.hourlyCostPerInstance, "PaaS", null);
  }

  const candidates = rates.iaas.map((size) => {
    const needed = getNeededInstances(numericRps, size.capacityRps);
    const serving = getIaasServingInstances(needed);
    const monthlyCompute = serving.reduce((sum, count) => sum + count * size.hourlyCost, 0)
      * rates.daysPerMonth;
    return { size, needed, serving, monthlyCompute };
  });
  const selected = candidates.reduce((best, candidate) => (
    candidate.monthlyCompute < best.monthlyCompute ? candidate : best
  ));

  return buildSimulation(selected.needed, selected.serving, selected.size.hourlyCost, "IaaS", selected.size.name);
}

function buildSimulation(needed, serving, costPerInstanceHour, model, vmSize) {
  const peakProvisionedInstances = Math.max(...needed);
  const fixedInstanceHours = peakProvisionedInstances * rates.monthHours;
  const neededInstanceHours = needed.reduce((sum, count) => sum + count, 0) * rates.daysPerMonth;
  const servingInstanceHours = serving.reduce((sum, count) => sum + count, 0) * rates.daysPerMonth;
  const fixedMonthlyCompute = fixedInstanceHours * costPerInstanceHour;
  const elasticMonthlyCompute = servingInstanceHours * costPerInstanceHour;
  const dailyBreachHours = needed.reduce(
    (total, count, hour) => total + (serving[hour] < count ? 1 : 0),
    0,
  );

  return {
    model,
    vmSize,
    peakProvisionedInstances,
    fixedMonthlyCompute,
    elasticMonthlyCompute,
    moneySaved: fixedMonthlyCompute - elasticMonthlyCompute,
    wastePercent: fixedInstanceHours === 0
      ? 0
      : ((fixedInstanceHours - neededInstanceHours) / fixedInstanceHours) * 100,
    slaBreachHours: dailyBreachHours * rates.daysPerMonth,
    chartData: needed.map((neededInstances, hour) => ({
      hour: `${String(hour).padStart(2, "0")}:00`,
      needed: neededInstances,
      serving: serving[hour],
      fixedPeak: peakProvisionedInstances,
    })),
  };
}
