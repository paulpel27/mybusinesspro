// CRM logic: contacts, the deal pipeline and follow-up activities.

export const CONTACT_TYPES = {
  customer: { label: "Customer", tone: "ok" },
  prospect: { label: "Prospect", tone: "accent" },
  partner: { label: "Partner", tone: "neutral" },
  other: { label: "Other", tone: "neutral" },
};

export const DEAL_STAGES = [
  { value: "lead", label: "Lead", probability: 10, tone: "neutral" },
  { value: "qualified", label: "Qualified", probability: 25, tone: "accent" },
  { value: "proposal", label: "Proposal", probability: 50, tone: "warn" },
  { value: "negotiation", label: "Negotiation", probability: 75, tone: "warn" },
  { value: "won", label: "Won", probability: 100, tone: "ok" },
  { value: "lost", label: "Lost", probability: 0, tone: "danger" },
];

export const OPEN_STAGES = DEAL_STAGES.filter((stage) => stage.value !== "won" && stage.value !== "lost").map(
  (stage) => stage.value
);

export const DEAL_SOURCES = ["Website", "Referral", "Network", "Campaign", "Existing customer", "Other"];

export const ACTIVITY_TYPES = {
  call: { label: "Call", tone: "accent" },
  email: { label: "Email", tone: "accent" },
  meeting: { label: "Meeting", tone: "warn" },
  task: { label: "To-do", tone: "neutral" },
  note: { label: "Note", tone: "neutral" },
};

export function stageOf(value) {
  return DEAL_STAGES.find((stage) => stage.value === value) || DEAL_STAGES[0];
}

export function isOpenDeal(deal) {
  return OPEN_STAGES.includes(deal.stage);
}

export function isWon(deal) {
  return deal.stage === "won";
}

export function isLost(deal) {
  return deal.stage === "lost";
}

export function openDeals(deals) {
  return deals.filter(isOpenDeal);
}

export function pipelineValue(deals) {
  return openDeals(deals).reduce((sum, deal) => sum + (Number(deal.value) || 0), 0);
}

// Expected revenue: every open deal at its stage probability.
export function weightedValue(deals) {
  return openDeals(deals).reduce((sum, deal) => {
    const probability = Number(deal.probability ?? stageOf(deal.stage).probability) || 0;
    return sum + ((Number(deal.value) || 0) * probability) / 100;
  }, 0);
}

export function dealsByStage(deals) {
  return DEAL_STAGES.filter((stage) => OPEN_STAGES.includes(stage.value)).map((stage) => {
    const rows = deals.filter((deal) => deal.stage === stage.value);
    return {
      ...stage,
      deals: rows,
      value: rows.reduce((sum, deal) => sum + (Number(deal.value) || 0), 0),
    };
  });
}

export function closedDeals(deals) {
  return deals.filter((deal) => isWon(deal) || isLost(deal));
}

export function winRate(deals) {
  const closed = closedDeals(deals);
  if (!closed.length) return 0;
  return (closed.filter(isWon).length / closed.length) * 100;
}

export function wonInPeriod(deals, from, to) {
  return deals.filter((deal) => {
    if (!isWon(deal)) return false;
    const date = deal.wonDate || deal.expectedCloseDate || "";
    return date >= from && date <= to;
  });
}

export function dealsClosingBetween(deals, from, to) {
  return openDeals(deals)
    .filter((deal) => deal.expectedCloseDate && deal.expectedCloseDate >= from && deal.expectedCloseDate <= to)
    .sort((a, b) => String(a.expectedCloseDate).localeCompare(String(b.expectedCloseDate)));
}

export function activityStatus(activity, today) {
  if (activity.done) return "done";
  if (!activity.dueDate) return "open";
  if (activity.dueDate < today) return "overdue";
  if (activity.dueDate === today) return "today";
  return "upcoming";
}

export const ACTIVITY_STATUS_TONES = {
  done: "ok",
  overdue: "danger",
  today: "warn",
  upcoming: "accent",
  open: "neutral",
};

export const ACTIVITY_STATUS_LABELS = {
  done: "Done",
  overdue: "Overdue",
  today: "Today",
  upcoming: "Planned",
  open: "Open",
};

export function openActivities(activities) {
  return activities.filter((activity) => !activity.done);
}

export function dueActivities(activities, today, days = 14) {
  const until = new Date(`${today}T00:00:00Z`);
  until.setUTCDate(until.getUTCDate() + days);
  const limit = until.toISOString().slice(0, 10);
  return openActivities(activities)
    .filter((activity) => activity.dueDate && activity.dueDate <= limit)
    .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
}

export function overdueActivities(activities, today) {
  return openActivities(activities).filter((activity) => activity.dueDate && activity.dueDate < today);
}

export function contactName(contact) {
  if (!contact) return "—";
  return contact.name || contact.contactPerson || "—";
}

export function contactType(contact) {
  return CONTACT_TYPES[contact?.type] || CONTACT_TYPES.other;
}

export function crmSummary({ contacts, deals, activities, today }) {
  return {
    contacts: contacts.length,
    customers: contacts.filter((contact) => contact.type === "customer").length,
    openDeals: openDeals(deals).length,
    pipeline: pipelineValue(deals),
    weighted: weightedValue(deals),
    winRate: winRate(deals),
    openActivities: openActivities(activities).length,
    overdue: overdueActivities(activities, today).length,
  };
}