import { rates } from "../config/rates.js";
import { getNeededInstances } from "./costs.js";

export function buildBreakEvenSeries(workload, cloudEstimate, months = 36) {
  if (!cloudEstimate || cloudEstimate.model === "On-premise") {
    throw new Error("Choose a cloud cost estimate for the break-even comparison.");
  }
  if (!Number.isInteger(months) || months < 1) {
    throw new Error("Break-even period must be a whole number of months greater than zero.");
  }

  const peakRps = Math.max(...workload.hourlyRps.map(Number));
  const servers = getNeededInstances([peakRps], rates.onPremise.capacityRps)[0];
  const onPremiseMonthlyRunningCost = servers * rates.onPremise.monthlyCostPerServer;
  const data = Array.from({ length: months }, (_, index) => {
    const month = index + 1;
    return {
      month,
      onPremise: rates.onPremise.hardwareCost + onPremiseMonthlyRunningCost * month,
      cloud: cloudEstimate.total * month,
    };
  });
  const firstBreakEven = data.find((point) => point.onPremise <= point.cloud);

  return {
    cloudModel: cloudEstimate.model,
    servers,
    data,
    breakEvenMonth: firstBreakEven?.month ?? null,
    finalOnPremise: data[data.length - 1].onPremise,
    finalCloud: data[data.length - 1].cloud,
  };
}
