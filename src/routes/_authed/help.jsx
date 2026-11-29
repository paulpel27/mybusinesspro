import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Filter, HardDrive, Lock, Mail, Moon, Upload } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import HelpModuleCard from "@/components/help/HelpModuleCard";
import ImportCard from "@/components/help/ImportCard";
import LegalNotice from "@/components/help/LegalNotice";
import {
  DATA_NOTES,
  FILTER_NOTES,
  HELP_MODULES,
  IMPORT_NOTES,
  IMPORT_TABLES,
  QUICK_START,
  SECURITY_NOTES,
  WORKSPACE_NOTES,
} from "@/lib/helpContent";

export const Route = createFileRoute("/_authed/help")({ component: HelpPage });

function HelpPage() {
  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Workspace"
        title="Help & documentation"
        description="What every screen in MyBusinessPro does, how your records are stored, and the terms this software is offered under."
      />

      <Section title="Quick start" description="From an empty workspace to a complete month in four steps.">
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_START.map((step, index) => (
            <li key={step.title} className="neo-inset-sm p-4">
              <span className="grid h-7 w-7 place-items-center rounded-full neo-panel-sm font-heading text-xs font-semibold text-[color:var(--neo-accent)]">
                {index + 1}
              </span>
              <p className="mt-2.5 font-heading text-[13px] font-semibold text-[color:var(--neo-ink)]">{step.title}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">{step.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        title="Background, quick create and exiting"
        description="The background switch and the Exit button in the top bar, and the + button that follows you through the app."
      >
        <ul className="space-y-2.5">
          {WORKSPACE_NOTES.map((note) => (
            <li key={note} className="flex gap-2.5 text-xs leading-relaxed text-[color:var(--neo-ink-soft)]">
              <Moon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--neo-accent)]" />
              <span>{note}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Every part of the workspace" description="What each screen does and where the numbers come from.">
        <div className="grid gap-3 md:grid-cols-2">
          {HELP_MODULES.map((module) => (
            <HelpModuleCard key={module.to} module={module} />
          ))}
        </div>
      </Section>

      <Section
        title="Filtering and reporting periods"
        description="How to narrow a list or a chart to the period you are reporting on."
      >
        <ul className="space-y-2.5">
          {FILTER_NOTES.map((note) => (
            <li key={note} className="flex gap-2.5 text-xs leading-relaxed text-[color:var(--neo-ink-soft)]">
              <Filter className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--neo-accent)]" />
              <span>{note}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="Importing from CSV"
        description="Fill a list from a spreadsheet instead of typing it in: employees, invoices, journal entries and the chart of accounts."
      >
        <ul className="space-y-2.5">
          {IMPORT_NOTES.map((note) => (
            <li key={note} className="flex gap-2.5 text-xs leading-relaxed text-[color:var(--neo-ink-soft)]">
              <Upload className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--neo-accent)]" />
              <span>{note}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {IMPORT_TABLES.map((item) => (
            <ImportCard key={item.title} item={item} />
          ))}
        </div>
      </Section>

      <Section title="Access code and encrypted backups" description="A code opens the app, and backups leave the device encrypted.">
        <ul className="space-y-2.5">
          {SECURITY_NOTES.map((note) => (
            <li key={note} className="flex gap-2.5 text-xs leading-relaxed text-[color:var(--neo-ink-soft)]">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--neo-accent)]" />
              <span>{note}</span>
            </li>
          ))}
        </ul>
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Where your records live" description="A local workspace, with no account and no server.">
          <ul className="space-y-2.5">
            {DATA_NOTES.map((note) => (
              <li key={note} className="flex gap-2.5 text-xs leading-relaxed text-[color:var(--neo-ink-soft)]">
                <HardDrive className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--neo-accent)]" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="About this software" description="Who builds it and how to get in touch.">
          <p className="text-xs leading-relaxed text-[color:var(--neo-ink-soft)]">
            MyBusinessPro is developed by <span className="font-semibold text-[color:var(--neo-ink)]">Peltagsoftware</span> in the
            Netherlands.
          </p>
          <div className="mt-4 space-y-2">
            <a href="mailto:peltagsoftware@gmail.com" className="neo-btn w-full justify-start px-4 py-3 text-xs font-semibold">
              <Mail className="h-4 w-4" /> peltagsoftware@gmail.com
            </a>
            <a
              href="https://info.pelsoft.org"
              target="_blank"
              rel="noreferrer"
              className="neo-btn w-full justify-start px-4 py-3 text-xs font-semibold"
            >
              <ExternalLink className="h-4 w-4" /> Other software by Peltagsoftware
            </a>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
            When you report a problem, mention the payroll period, the employee and the screen you were on.
          </p>
        </Section>
      </div>

      <LegalNotice />
    </div>
  );
}