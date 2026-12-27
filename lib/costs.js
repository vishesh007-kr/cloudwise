import { rates } from "../config/rates.js";

export function getNeededInstances(hourlyRps, capacityRps) {
  return hourlyRps.map((rps) => Math.max(
    rates.minimumInstances,
    Math.ceil(Number(rps) / (capacityRps * rates.targetUtilisation)),
  ));
}

export function getIaasServingInstances(needed) {
  return needed.map((count, hour) => Math.min(count, needed[(hour + 23) % 24]));
}

export function getPaasServingInstances(needed) {
  if (!Array.isArray(needed) || needed.length !== 24) {
    throw new Error("PaaS serving calculation needs exactly 24 hourly needed-instance values.");
  }

  // A new instance can serve only after its needed count appears in two consecutive hours.
  const hourlyCaps = needed.map((count, hour) => Math.min(count, needed[(hour + 23) % 24]));
  // Pick the steady daily hour-23 serving count so hour 0 wraps from yesterday.
  const startAtHour23 = Math.min(...hourlyCaps.map((cap, hour) => cap + 23 - hour));
  const serving = [];
  let previousHour = startAtHour23;

  for (const capacityLimit of hourlyCaps) {
    const current = Math.min(capacityLimit, previousHour + 1);
    serving.push(current);
    previousHour = current;
  }

  return serving;
}

export function findCheapestReservedMix(hourlyRps) {
  const candidates = [];

  for (const size of rates.iaas) {
    const needed = getNeededInstances(hourlyRps, size.capacityRps);
    const serving = getIaasServingInstances(needed);
    const reserveCounts = [...new Set([0, ...serving])].sort((a, b) => a - b);

    for (const reservedInstances of reserveCounts) {
      const reservedCompute = reservedInstances
        * size.hourlyCost
        * (1 - rates.reservedDiscount)
        * rates.monthHours;
      const onDemandInstanceHours = serving.reduce(
        (sum, count) => sum + Math.max(0, count - reservedInstances),
        0,
      ) * rates.daysPerMonth;
      const onDemandCompute = onDemandInstanceHours * size.hourlyCost;
      const dailyBreaches = needed.reduce(
        (total, count, hour) => total + (serving[hour] < count ? 1 : 0),
        0,
      );

      candidates.push({
        size: size.name,
        reservedInstances,
        onDemandInstanceHours,
        compute: reservedCompute + onDemandCompute,
        slaBreachHours: dailyBreaches * rates.daysPerMonth,
      });
    }
  }

  return candidates.reduce((best, candidate) => candidate.compute < best.compute ? candidate : best);
}

export function estimateMonthlyCosts(workload) {
  const hourlyRps = workload.hourlyRps.map(Number);
  const storage = Number(workload.storageGb) * rates.storageCostPerGb;
  const transfer = Number(workload.dataOutGb) * rates.transferCostPerGb;

  const onDemandCandidates = rates.iaas.map((size) => {
    const needed = getNeededInstances(hourlyRps, size.capacityRps);
    const serving = getIaasServingInstances(needed);
    const compute = serving.reduce((sum, count) => sum + count * size.hourlyCost, 0) * rates.daysPerMonth;
    const slaBreachHours = needed.reduce((total, count, hour) => total + (serving[hour] < count ? 1 : 0), 0) * rates.daysPerMonth;
    return { size: size.name, compute, slaBreachHours };
  });
  const onDemand = cheapest(onDemandCandidates);

  const peakRps = Math.max(...hourlyRps);
  const reservedCandidates = rates.iaas.map((size) => {
    const instances = getNeededInstances([peakRps], size.capacityRps)[0];
    return {
      size: size.name,
      instances,
      compute: instances * size.hourlyCost * (1 - rates.reservedDiscount) * rates.monthHours,
    };
  });
  const reserved = cheapest(reservedCandidates);

  const paasNeeded = getNeededInstances(hourlyRps, rates.paas.capacityRps);
  const paasServing = getPaasServingInstances(paasNeeded);
  const paasCompute = paasServing.reduce((sum, count) => sum + count, 0)
    * rates.paas.hourlyCostPerInstance * rates.daysPerMonth;
  const paasDailyBreaches = paasNeeded.reduce(
    (total, count, hour) => total + (paasServing[hour] < count ? 1 : 0),
    0,
  );

  const onPremiseServers = getNeededInstances([peakRps], rates.onPremise.capacityRps)[0];
  const reservedMix = findCheapestReservedMix(hourlyRps);

  return [
    makeCost("On-demand IaaS", onDemand.compute, storage, transfer, `${onDemand.size} VMs; cheapest of all three sizes`, onDemand.slaBreachHours),
    makeCost("Reserved IaaS", reserved.compute, storage, transfer, `${reserved.instances} ${reserved.size} VMs sized for peak; 40% discount for 720 hours`, 0),
    makeCost("PaaS", paasCompute, storage, transfer, "Serving instances follow the hourly scale-up rule", paasDailyBreaches * rates.daysPerMonth),
    makeCost("SaaS", Number(workload.users) * rates.saas.monthlyCostPerUser, 0, 0, `${workload.users} users; unlimited capacity`, 0),
    makeCost(
      "On-premise",
      rates.onPremise.hardwareCost / rates.onPremise.amortisationMonths
        + onPremiseServers * rates.onPremise.monthlyCostPerServer,
      0,
      0,
      `${onPremiseServers} Large servers sized for peak; hardware amortised over 36 months`,
      0,
    ),
    makeCost(
      "Auto reserved + on-demand",
      reservedMix.compute,
      storage,
      transfer,
      `${reservedMix.reservedInstances} reserved ${reservedMix.size} VMs plus ${reservedMix.onDemandInstanceHours} on-demand instance-hours; cheapest mix`,
      reservedMix.slaBreachHours,
    ),
  ];
}

function cheapest(candidates) {
  return candidates.reduce((best, candidate) => candidate.compute < best.compute ? candidate : best);
}

function makeCost(model, compute, storage, transfer, details, slaBreachHours) {
  return {
    model,
    compute,
    storage,
    transfer,
    total: compute + storage + transfer,
    details,
    slaBreachHours,
  };
}
