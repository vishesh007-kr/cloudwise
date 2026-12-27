export const metadata = {
  title: "How we decide | CloudWise",
};

const rules = [
  {
    title: "1. Validate the workload",
    text: "Require a workload name, a whole number of users greater than zero, exactly 24 non-negative hourly request rates, and non-negative storage and monthly data-out values.",
  },
  {
    title: "2. Check operating-system control",
    text: "If OS control is needed, recommend IaaS. Otherwise check whether PaaS can serve the hourly demand with its one-instance-per-hour scale-up rule and next-hour activation. If that causes any SLA breach hours, recommend SaaS because it has unlimited capacity, even if its estimate costs more. If PaaS meets demand, compare the estimated monthly costs and recommend the cheaper model. PaaS includes estimated compute, storage, and transfer; SaaS is priced per user.",
  },
  {
    title: "3. Check campus data requirements",
    text: "If data must stay on campus, recommend hybrid cloud when peak request rate divided by average request rate is at least 3. Otherwise recommend private cloud.",
  },
  {
    title: "4. Check organisation sharing",
    text: "If data does not need to stay on campus and several organisations share the workload, recommend community cloud.",
  },
  {
    title: "5. Use public cloud by default",
    text: "If neither the campus-data nor shared-organisation rule applies, recommend public cloud.",
  },
];

const assumptions = [
  "The 24-hour request curve repeats daily, so hour 0 follows hour 23.",
  "Needed instances = max(1, ceil(req/s ÷ (capacity × 70%))). Target utilisation is 70%; IaaS and PaaS bill at least one serving instance every hour.",
  "IaaS serving instances each hour = min(needed now, needed in the previous hour).",
  "PaaS serving instances each hour = min(needed now, needed in the previous hour, serving in the previous hour + 1). A new instance serves only from the next hour, and at most one is added per hour. Billing uses serving instances.",
  "An SLA breach hour is any hour where serving instances are fewer than needed instances.",
  "A month has 30 days, or 720 hours.",
  "For on-demand IaaS, calculate the monthly cost of all three VM sizes and use the cheapest monthly result. Reserved IaaS gets 40% off and is billed for all 720 hours.",
  "Reserved-only IaaS and on-premise are sized for peak demand. On-premise uses Large capacity (400 req/s), spreads ₹2,40,000 hardware cost over 36 months, and adds ₹3,000 per server-month.",
  "The automatic reserved/on-demand mix checks each VM size and distinct serving counts. Reserved instances cost 40% less and are billed for 720 hours; on-demand covers serving instances above the reserved count. SLA hours still use the IaaS serving rule.",
  "The elasticity baseline provisions the peak needed-instance count for all 720 hours. Fixed-peak waste = (fixed-peak instance-hours - needed instance-hours) ÷ fixed-peak instance-hours.",
  "Elasticity savings compare fixed-peak compute with elastic serving compute, using the same hourly instance price. IaaS uses the size with the cheapest elastic monthly compute cost.",
  "The break-even chart charges the full ₹2,40,000 on-premise hardware cost in month 1, then adds per-server running cost each month. Cloud cumulative cost is the selected monthly estimate multiplied by the month number.",
  "The print report is formatted in the browser for printing or saving as PDF; it does not create a server-side file.",
  "Storage costs ₹2 per GB-month and data transfer out costs ₹5 per GB.",
  "Storage and transfer charges apply to IaaS and PaaS, not SaaS or on-premise. PaaS estimates include storage and transfer. SaaS estimates use ₹150 per user per month.",
  "PaaS cost and SLA estimates use the steady repeating 24-hour serving curve with hour 0 wrapping from hour 23, then multiply daily totals by 30.",
  "If campus data and shared organisations are both selected, the campus-data rule takes priority because it appears first in the deployment rules.",
];

export default function HowWeDecidePage() {
  return (
    <main className="page-shell">
      <header className="page-heading">
        <p className="eyebrow">CloudWise · Method</p>
        <h1>How we decide</h1>
        <p>Recommendations follow these rules in order.</p>
      </header>
      <section className="method-list" aria-label="Recommendation rules">
        {rules.map((rule) => (
          <article className="method-card" key={rule.title}>
            <h2>{rule.title}</h2>
            <p>{rule.text}</p>
          </article>
        ))}
      </section>
      <section className="method-assumptions">
        <h2>Assumptions used</h2>
        <ul>
          {assumptions.map((assumption) => <li key={assumption}>{assumption}</li>)}
        </ul>
      </section>
    </main>
  );
}
