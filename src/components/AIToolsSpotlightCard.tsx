import { ArrowUpRight, Bot, CodeXml, FileUser, TableProperties, Workflow } from 'lucide-react';

interface AIToolsSpotlightCardProps {
  onOpenAITools: (toolId?: string) => void;
  onOpenAutomationLab: () => void;
}

const FEATURED_TOOLS = [
  {
    id: 'resume-analyzer',
    label: 'Resume Analyzer',
    note: 'ATS gaps & bullet upgrades',
    color: '#f6b7cb',
    icon: FileUser,
  },
  {
    id: 'code-explainer',
    label: 'Code Explainer',
    note: 'Line-by-line & edge cases',
    color: '#c9ecd8',
    icon: CodeXml,
  },
  {
    id: 'csv-data-analyzer',
    label: 'CSV Analyzer',
    note: 'Safe stats & Gemini insights',
    color: '#ffd3b0',
    icon: TableProperties,
  },
  {
    id: 'workflow-builder-ai',
    label: 'Workflow Builder',
    note: 'Drag-and-drop DAG canvas',
    color: '#dfd1fa',
    icon: Workflow,
  },
] as const;

export default function AIToolsSpotlightCard({
  onOpenAITools,
  onOpenAutomationLab,
}: AIToolsSpotlightCardProps) {
  return (
    <section
      aria-labelledby="ai-tools-spotlight-heading"
      className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
    >
      <div
        className="relative overflow-hidden rounded-3xl border-2 border-[#29212b] bg-[#fffaf0] p-5 shadow-[6px_6px_0_#29212b] sm:p-7"
        style={{ backgroundImage: 'radial-gradient(#7e28531b 1px, transparent 1px)', backgroundSize: '18px 18px' }}
      >
        <span
          aria-hidden="true"
          className="absolute -top-2.5 right-8 hidden h-5 w-24 rotate-2 border border-black/15 bg-[#f5deb3]/90 sm:block"
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          {/* Left Copy & Primary CTAs */}
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-1.5 rounded-md border border-[#29212b] bg-[#fff19e] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#29212b] shadow-[2px_2px_0_#29212b]">
              <Bot className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
              KL Automate · Live Workspace
            </div>

            <h2
              id="ai-tools-spotlight-heading"
              className="mt-3 font-editorial text-2xl font-semibold tracking-tight text-[#29212b] sm:text-3xl"
            >
              Try 12 Real AI Automation Tools
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-[#433747]">
              Built with Express, Gemini, and Firebase — run practical career, coding, and data workflows, build visual DAG pipelines, and revisit your private run history.
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={() => onOpenAITools()}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border-2 border-[#29212b] bg-[#7e2853] px-4 py-2 text-sm font-bold text-white shadow-[3px_3px_0_#29212b] transition-transform hover:-translate-y-0.5 hover:bg-[#621f40] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853]"
              >
                Open AI Tools Hub
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenAutomationLab}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border-2 border-[#29212b] bg-white px-4 py-2 text-sm font-bold text-[#29212b] shadow-[3px_3px_0_#29212b] transition-transform hover:-translate-y-0.5 hover:bg-[#c9ecd8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853]"
              >
                <Workflow className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                Visit Automation Lab
              </button>
            </div>
          </div>

          {/* Right Quick-Launch Pastel Tool Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
            {FEATURED_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onOpenAITools(tool.id)}
                  style={{ backgroundColor: tool.color }}
                  className="group flex items-start justify-between gap-3 rounded-2xl border-2 border-[#29212b] p-4 text-left shadow-[3px_3px_0_#29212b] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853]"
                >
                  <div className="flex items-start gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#29212b] bg-white shadow-[2px_2px_0_#29212b]">
                      <Icon className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="block font-editorial text-lg font-semibold leading-tight text-[#29212b]">
                        {tool.label}
                      </span>
                      <span className="mt-0.5 block text-xs text-[#3c3040]">{tool.note}</span>
                    </div>
                  </div>
                  <ArrowUpRight
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#29212b] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
