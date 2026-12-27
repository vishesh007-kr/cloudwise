import { estimateMonthlyCosts } from "./costs.js";

export function recommendWorkload(workload) {
  const peakRps = Math.max(...workload.hourlyRps.map(Number));
  const averageRps = workload.hourlyRps.reduce((sum, value) => sum + Number(value), 0) / 24;
  const peakToAverageRatio = averageRps === 0 ? 1 : peakRps / averageRps;

  const service = recommendServiceModel(workload, peakRps);
  const deployment = recommendDeploymentModel(workload, peakToAverageRatio);

  return {
    peakRps,
    averageRps,
    peakToAverageRatio,
    service,
    deployment,
  };
}

function recommendServiceModel(workload, peakRps) {
  if (workload.osControlNeeded) {
    return {
      model: "IaaS",
      reason: "You selected OS control, so IaaS is recommended because it provides operating-system control.",
    };
  }

  const estimates = estimateMonthlyCosts(workload);
  const paas = estimates.find((estimate) => estimate.model === "PaaS");
  const saas = estimates.find((estimate) => estimate.model === "SaaS");
  const paasMonthlyCost = paas.total;
  const paasSlaBreachHours = paas.slaBreachHours;
  const saasMonthlyCost = saas.total;
  const monthlyCosts = {
    paas: paasMonthlyCost,
    paasSlaBreachHours,
    saas: saasMonthlyCost,
  };

  if (paasSlaBreachHours === 0 && paasMonthlyCost <= saasMonthlyCost) {
    return {
      model: "PaaS",
      reason: `OS control is not required. For your ${peakRps} req/s peak, PaaS is the lower estimated monthly cost: ₹${formatRupees(paasMonthlyCost)} including storage and transfer, versus ₹${formatRupees(saasMonthlyCost)} for SaaS.`,
      monthlyCosts,
    };
  }

  return {
    model: "SaaS",
    reason: paasSlaBreachHours > 0
      ? `OS control is not required. The PaaS scale-up rule would leave demand unmet for ${paasSlaBreachHours} hours in the 720-hour month. SaaS has unlimited capacity; its estimated cost is ₹${formatRupees(saasMonthlyCost)} per month versus ₹${formatRupees(paasMonthlyCost)} for PaaS.`
      : `OS control is not required. Both models meet capacity, and SaaS is the lower estimated monthly cost for ${workload.users} users: ₹${formatRupees(saasMonthlyCost)}, versus ₹${formatRupees(paasMonthlyCost)} for PaaS including storage and transfer.`,
    monthlyCosts,
  };
}

function recommendDeploymentModel(workload, peakToAverageRatio) {
  if (workload.dataMustStayOnCampus) {
    if (peakToAverageRatio >= 3) {
      return {
        model: "Hybrid cloud",
        reason: `You require campus data, and peak traffic (${peakToAverageRatio.toFixed(2)} times the average) is at least 3 times the average. Hybrid cloud keeps sensitive data on campus and can use cloud capacity for peaks.`,
      };
    }

    return {
      model: "Private cloud",
      reason: `You require data to stay on campus, and the peak-to-average traffic ratio is ${peakToAverageRatio.toFixed(2)}, below 3. Private cloud keeps the workload on campus.`,
    };
  }

  if (workload.sharedByOrganisations) {
    return {
      model: "Community cloud",
      reason: "You said several organisations share this workload, so community cloud is recommended for their shared infrastructure.",
    };
  }

  return {
    model: "Public cloud",
    reason: "The workload does not need campus-only data and is not shared by several organisations, so public cloud is recommended.",
  };
}

function formatRupees(amount) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(amount);
}
