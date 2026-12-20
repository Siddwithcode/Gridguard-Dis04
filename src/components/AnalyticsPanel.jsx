import { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  Crosshair,
  ShieldAlert,
  Siren,
  UsersRound,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import NodeInspector from "./NodeInspector.jsx";

const tabDefinitions = [
  { id: "impact", label: "Impact Overview", Icon: Activity },
  { id: "critical", label: "Critical Nodes", Icon: Crosshair },
  { id: "inspector", label: "Node Inspector", Icon: Siren },
];

function formatPopulation(value) {
  return new Intl.NumberFormat("en-US", { notation: "compact" }).format(value);
}

function AnimatedValue({ value }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={value}
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.18 }}
        className="block truncate text-base font-semibold leading-5 text-slate-100"
      >
        {value}
      </motion.span>
    </AnimatePresence>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  const affected = payload.find((item) => item.dataKey === "populationAffected");
  const failed = payload.find((item) => item.dataKey === "failedCount");

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-950/95 px-3 py-2 shadow-xl">
      <p className="mb-1 text-[10px] font-semibold text-slate-200">+{label}h</p>
      {affected && (
        <p className="text-[10px] text-cyan-200">
          Population affected: {Number(affected.value).toLocaleString("en-US")}
        </p>
      )}
      {failed && <p className="text-[10px] text-rose-300">Failed nodes: {failed.value}</p>}
    </div>
  );
}

function KpiCard({ label, value, Icon, accent }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-950/65 px-2.5 py-2.5">
      <div className="mb-1.5 flex items-center justify-between gap-1">
        <p className="truncate text-[8px] font-semibold uppercase tracking-[0.12em] text-slate-500">
          {label}
        </p>
        <Icon aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 ${accent}`} />
      </div>
      <AnimatedValue value={value} />
    </div>
  );
}

function ImpactOverview({
  nodes,
  nodeStates,
  timelineData,
  initialFailedIds,
  elapsedHours,
}) {
  const waveGroups = useMemo(() => {
    const groups = new Map();
    for (const node of nodes) {
      const state = nodeStates[node.id];
      if (state.status === "OPERATIONAL") continue;
      const wave = state.wave ?? 0;
      if (!groups.has(wave)) groups.set(wave, []);
      groups.get(wave).push({ node, state });
    }
    return [...groups.entries()].sort(([left], [right]) => left - right);
  }, [nodes, nodeStates]);

  return (
    <div className="space-y-4 p-3">
      <section className="rounded-xl border border-slate-800 bg-slate-950/45 p-3">
        <div className="mb-2">
          <h3 className="text-[11px] font-semibold text-slate-100">
            Projected Population Affected &amp; Failed Nodes (0h–24h)
          </h3>
          <p className="mt-1 text-[9px] text-slate-500">
            Population uses the left axis; failed infrastructure uses the right.
          </p>
        </div>
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timelineData} margin={{ top: 12, right: 2, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="populationFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.34} />
                  <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="failedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fb7185" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#fb7185" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1e293b" strokeDasharray="3 4" vertical={false} />
              <XAxis
                type="number"
                dataKey="hour"
                domain={[0, 24]}
                ticks={[0, 4, 8, 12, 18, 24]}
                tick={{ fill: "#64748b", fontSize: 9 }}
                axisLine={{ stroke: "#334155" }}
                tickLine={false}
                tickFormatter={(hour) => `${hour}h`}
              />
              <YAxis
                yAxisId="population"
                tick={{ fill: "#64748b", fontSize: 8 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={formatPopulation}
              />
              <YAxis
                yAxisId="failed"
                orientation="right"
                allowDecimals={false}
                tick={{ fill: "#64748b", fontSize: 8 }}
                axisLine={false}
                tickLine={false}
                width={24}
              />
              <Tooltip content={<ChartTooltip />} />
              <Legend
                verticalAlign="top"
                height={24}
                iconType="circle"
                iconSize={6}
                wrapperStyle={{ color: "#94a3b8", fontSize: 9 }}
              />
              <ReferenceLine
                x={elapsedHours}
                stroke="#fbbf24"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{
                  value: "NOW",
                  position: "insideTopRight",
                  fill: "#fbbf24",
                  fontSize: 8,
                }}
              />
              <Area
                yAxisId="population"
                type="monotone"
                dataKey="populationAffected"
                name="Population affected"
                stroke="#22d3ee"
                strokeWidth={2}
                fill="url(#populationFill)"
                activeDot={{ r: 3, strokeWidth: 0 }}
              />
              <Area
                yAxisId="failed"
                type="monotone"
                dataKey="failedCount"
                name="Failed nodes"
                stroke="#fb7185"
                strokeWidth={1.7}
                fill="url(#failedFill)"
                activeDot={{ r: 3, strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-950/45 p-3">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-[11px] font-semibold text-slate-100">Cascade event log</h3>
            <p className="mt-0.5 text-[9px] text-slate-500">
              {initialFailedIds.length
                ? `Impact state at +${elapsedHours}h`
                : "Waiting for a simulated outage"}
            </p>
          </div>
          <span className="rounded-md border border-slate-800 px-1.5 py-1 text-[9px] text-slate-500">
            {waveGroups.reduce((count, [, events]) => count + events.length, 0)} events
          </span>
        </div>

        {waveGroups.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-800 px-3 py-5 text-center text-[10px] text-slate-500">
            Choose a preset or toggle a node outage to generate cascade events.
          </div>
        ) : (
          <div className="space-y-3">
            {waveGroups.map(([wave, events]) => (
              <div key={wave}>
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="rounded-md border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[9px] font-bold text-slate-300">
                    WAVE {wave}
                  </span>
                  <span className="h-px flex-1 bg-slate-800" />
                  <span className="text-[9px] text-slate-600">{events.length} nodes</span>
                </div>
                <ul className="space-y-1">
                  {events.map(({ node, state }) => (
                    <li
                      key={node.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/70 px-2.5 py-2"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[10px] font-medium text-slate-200">
                          {node.name}
                        </span>
                        <span className="text-[8px] uppercase tracking-wide text-slate-600">
                          {node.category}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[8px] font-semibold ${
                          state.status === "FAILED"
                            ? "bg-red-400/10 text-red-300"
                            : "bg-amber-400/10 text-amber-200"
                        }`}
                      >
                        {state.status === "FAILED" ? "FAILED" : "DEGRADED"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function CriticalNodes({ criticalNodes, onSimulateFailure }) {
  return (
    <div className="space-y-2.5 p-3">
      <div className="rounded-xl border border-violet-400/15 bg-violet-400/[0.04] p-3">
        <p className="text-[10px] font-semibold text-violet-200">
          N-1 single-point-of-failure ranking
        </p>
        <p className="mt-1 text-[9px] leading-4 text-slate-500">
          Each node is failed independently at +12h; the score combines downstream failures and
          impacted population.
        </p>
      </div>
      {criticalNodes.slice(0, 5).map((node, index) => (
        <motion.article
          key={node.id}
          layout
          className="rounded-xl border border-slate-800 bg-slate-950/55 p-3"
        >
          <div className="flex items-start gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-[10px] font-bold text-slate-300">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-semibold text-slate-100">{node.name}</p>
                  <p className="mt-0.5 text-[8px] uppercase tracking-wide text-slate-500">
                    {node.category} · {node.downstreamFailedCount} downstream failures
                  </p>
                </div>
                <span className="shrink-0 text-[10px] font-bold tabular-nums text-rose-300">
                  {node.criticalityScore.toFixed(1)}
                </span>
              </div>
              <div
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800"
                role="meter"
                aria-label={`Criticality score for ${node.name}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={node.criticalityScore}
              >
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${node.criticalityScore}%` }}
                  transition={{ duration: 0.55, delay: index * 0.04 }}
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500"
                />
              </div>
              <button
                type="button"
                onClick={() => onSimulateFailure(node.id)}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-red-400/20 bg-red-400/[0.06] px-2 py-1.5 text-[9px] font-semibold text-red-200 transition hover:border-red-400/40 hover:bg-red-400/10 focus:outline-none focus:ring-2 focus:ring-red-300/30"
              >
                <ShieldAlert aria-hidden="true" className="h-3 w-3" />
                Simulate Failure
              </button>
            </div>
          </div>
        </motion.article>
      ))}
    </div>
  );
}

export default function AnalyticsPanel({
  metrics,
  timelineData,
  elapsedHours,
  nodes,
  nodeStates,
  initialFailedIds,
  criticalNodes,
  activeTab,
  onTabChange,
  onSimulateFailure,
  selectedNode,
  selectedState,
  isInitialFailure,
  isMitigated,
  mitigatedNodeIds,
  onToggleOutage,
  onToggleMitigation,
  onCloseInspector,
  onClose,
  edges,
}) {
  const tabs = tabDefinitions;
  const kpis = [
    { label: "Failed nodes", value: metrics.failedCount, Icon: ShieldAlert, accent: "text-red-300" },
    {
      label: "Degraded / backup",
      value: metrics.degradedCount,
      Icon: Activity,
      accent: "text-amber-200",
    },
    {
      label: "Est. population affected",
      value: formatPopulation(metrics.totalPopulationAffected),
      Icon: UsersRound,
      accent: "text-cyan-200",
    },
    {
      label: "Max cascade depth",
      value: `${metrics.maxCascadeDepth} waves`,
      Icon: BarChart3,
      accent: "text-violet-200",
    },
  ];

  return (
    <aside className="flex h-full min-h-0 flex-col border-l border-slate-800 bg-slate-950/45">
      <section className="shrink-0 border-b border-slate-800 bg-slate-950/90 p-3">
        <div className="mb-2.5 flex items-center justify-between">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-cyan-300">
              Situation metrics
            </p>
            <h2 className="mt-0.5 text-xs font-semibold text-slate-100">Impact at +{elapsedHours}h</h2>
          </div>
          <div className="flex items-center gap-1">
            <span className="rounded-md border border-slate-800 bg-slate-900 px-1.5 py-1 text-[8px] text-slate-500">
              SIMULATED
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-100 xl:hidden"
              aria-label="Close analytics panel"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {kpis.map((kpi) => (
            <KpiCard key={kpi.label} {...kpi} />
          ))}
        </div>
      </section>

      <div
        role="tablist"
        aria-label="Analytics views"
        className="grid shrink-0 grid-cols-3 border-b border-slate-800 bg-slate-950/80 p-1"
      >
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            id={`analytics-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            aria-controls={`analytics-panel-${id}`}
            onClick={() => onTabChange(id)}
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[8px] font-semibold transition-colors sm:flex-row sm:text-[9px] ${
              activeTab === id
                ? "bg-slate-800 text-cyan-200 shadow-inner"
                : "text-slate-500 hover:bg-slate-900 hover:text-slate-300"
            }`}
          >
            <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      <div
        id={`analytics-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`analytics-tab-${activeTab}`}
        className="panel-scroll min-h-0 flex-1 overflow-y-auto"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            {activeTab === "impact" && (
              <ImpactOverview
                nodes={nodes}
                nodeStates={nodeStates}
                timelineData={timelineData}
                initialFailedIds={initialFailedIds}
                elapsedHours={elapsedHours}
              />
            )}
            {activeTab === "critical" && (
              <CriticalNodes
                criticalNodes={criticalNodes}
                onSimulateFailure={onSimulateFailure}
              />
            )}
            {activeTab === "inspector" && (
              <div className="p-3">
                <NodeInspector
                  node={selectedNode}
                  state={selectedState}
                  nodes={nodes}
                  edges={edges}
                  isInitialFailure={isInitialFailure}
                  isMitigated={isMitigated}
                  mitigatedNodeIds={mitigatedNodeIds}
                  onToggleOutage={onToggleOutage}
                  onToggleMitigation={onToggleMitigation}
                  onClose={onCloseInspector}
                />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </aside>
  );
}
