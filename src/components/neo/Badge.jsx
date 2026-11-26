import { cn } from "@/lib/utils";

const TONES = {
  neutral: "chip-neutral",
  accent: "chip-accent",
  ok: "chip-ok",
  warn: "chip-warn",
  danger: "chip-danger",
};

export default function Badge({ tone = "neutral", className, children }) {
  return <span className={cn("chip", TONES[tone] || TONES.neutral, className)}>{children}</span>;
}

export const STATUS_TONES = {
  active: "ok",
  inactive: "neutral",
  draft: "neutral",
  calculated: "accent",
  approved: "ok",
  finalized: "ok",
  paid: "accent",
  pending: "warn",
  submitted: "warn",
  rejected: "danger",
  reimbursed: "ok",
  posted: "ok",
};