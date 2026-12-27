export const rates = {
  targetUtilisation: 0.7,
  minimumInstances: 1,
  scaleUpDelayHours: 1,
  monthHours: 720,
  daysPerMonth: 30,
  iaas: [
    { name: "Small", hourlyCost: 4, capacityRps: 100 },
    { name: "Medium", hourlyCost: 8, capacityRps: 200 },
    { name: "Large", hourlyCost: 16, capacityRps: 400 },
  ],
  reservedDiscount: 0.4,
  paas: { hourlyCostPerInstance: 6, capacityRps: 150 },
  saas: { monthlyCostPerUser: 150 },
  onPremise: { hardwareCost: 240000, amortisationMonths: 36, monthlyCostPerServer: 3000, capacityRps: 400 },
  storageCostPerGb: 2,
  transferCostPerGb: 5,
};
