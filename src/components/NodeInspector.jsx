import { ArrowDownRight, ArrowUpRight, ShieldCheck, Siren, X } from "lucide-react";
import { getNodeLineage } from "../engine/cascadeEngine.js";

const statusStyles = {
  OPERATIONAL: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
  DEGRADED: "border-amber-400/25 bg-amber-400/10 text-amber-200",
  FAILED: "border-red-400/25 bg-red-400/10 text-red-200",
};

function formatPopulation(value) {
  return new Intl.NumberFormat("en-US").format(value);
}

function DependencyList({ title, Icon, nodeIds, nodeById, edges, direction, currentNodeId }) {
  const dependencies = nodeIds.map((id) => {
    const node = nodeById.get(id);
    const edge = edges.find((item) =>
      direction === "upstream"
        ? item.source === id && item.target === currentNodeId
        : item.source === currentNodeId && item.target === id,
    );
    return { node, edge };
  });

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-950/45 p-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300">
          <Icon aria-hidden="true" className="h-3.5 w-3.5 text-cyan-300" />
          {title}
        </h3>
        <span className="text-[9px] text-slate-600">{dependencies.length}</span>
      </div>
      {dependencies.length === 0 ? (
        <p className="text-[9px] text-slate-600">No direct dependencies in this graph.</p>
      ) : (
        <ul className="space-y-1.5">
          {dependencies.map(({ node, edge }) => (
            <li
              key={node.id}
              className="flex min-w-0 items-center justify-between gap-2 rounded-lg bg-slate-900/75 px-2 py-1.5"
            >
              <span className="min-w-0">
                <span className="block truncate text-[10px] font-medium text-slate-200">
                  {node.name}
                </span>
                <span className="block truncate text-[8px] text-slate-600">
                  {edge?.label || node.category}
                </span>
              </span>
              <span
                className={`shrink-0 rounded px-1 py-0.5 text-[7px] font-bold ${
                  edge?.dependencyType === "CRITICAL"
                    ? "bg-red-400/10 text-red-300"
                    : "bg-amber-400/10 text-amber-200"
                }`}
              >
                {edge?.dependencyType || node.category}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function NodeInspector({
  node,
  state,
  nodes,
  edges,
  isInitialFailure,
  isMitigated,
  onToggleOutage,
  onToggleMitigation,
  onClose,
}) {
  if (!node) {
    return (
      <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-4">
        <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
          <Siren aria-hidden="true" className="h-4 w-4" />
        </div>
        <h2 className="text-xs font-semibold text-slate-100">No node selected</h2>
        <p className="mt-1 text-[10px] leading-4 text-slate-500">
          Click a node on the graph to view its direct dependencies, operational state, and
          mitigation controls.
        </p>
      </section>
    );
  }

  const nodeById = new Map(nodes.map((item) => [item.id, item]));
  const lineage = getNodeLineage(node.id, nodes, edges);
  const triggeredBy = state.triggeredBy ? nodeById.get(state.triggeredBy) : null;

  return (
    <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/65 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[8px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            {node.category} infrastructure
          </p>
          <h2 className="mt-1 break-words text-sm font-semibold leading-5 text-slate-100">
            {node.name}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-slate-100"
          aria-label="Close node inspector"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div
        className={`inline-flex rounded-full border px-2 py-1 text-[9px] font-semibold ${
          statusStyles[state.status] || statusStyles.OPERATIONAL
        }`}
      >
        {state.status}
        {state.status === "FAILED" && ` · WAVE ${state.wave ?? 0}`}
        {state.status === "DEGRADED" &&
          state.hoursUntilFailure !== null &&
          ` · ${state.hoursUntilFailure}h until failure`}
      </div>

      <dl className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-slate-800 bg-slate-950/55 p-2.5">
          <dt className="text-[8px] uppercase tracking-wide text-slate-600">Population served</dt>
          <dd className="mt-1 text-xs font-semibold text-slate-100">
            {formatPopulation(node.populationServed)}
          </dd>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950/55 p-2.5">
          <dt className="text-[8px] uppercase tracking-wide text-slate-600">Backup capacity</dt>
          <dd className="mt-1 text-xs font-semibold text-slate-100">
            {state.effectiveBackupHours}h
            {isMitigated && <span className="ml-1 text-emerald-300">(+12h)</span>}
          </dd>
        </div>
      </dl>

      <div className="rounded-lg border border-slate-800 bg-slate-950/55 px-2.5 py-2">
        <p className="text-[8px] uppercase tracking-wide text-slate-600">Mitigation plan</p>
        <p className="mt-1 text-[10px] font-medium text-slate-200">{node.mitigationCost}</p>
        {triggeredBy && (
          <p className="mt-1 truncate text-[9px] text-slate-500">
            Cascade source: <span className="text-slate-300">{triggeredBy.name}</span>
          </p>
        )}
      </div>

      <DependencyList
        title="Depends on"
        Icon={ArrowUpRight}
        nodeIds={lineage.dependsOn}
        nodeById={nodeById}
        edges={edges}
        direction="upstream"
        currentNodeId={node.id}
      />
      <DependencyList
        title="Supports"
        Icon={ArrowDownRight}
        nodeIds={lineage.supports}
        nodeById={nodeById}
        edges={edges}
        direction="downstream"
        currentNodeId={node.id}
      />

      <div className="space-y-2 border-t border-slate-800 pt-3">
        <button
          type="button"
          onClick={() => onToggleOutage(node.id)}
          title={
            isInitialFailure
              ? "Remove this initial trigger; other dependency impacts may remain."
              : "Add this node as an initial outage trigger."
          }
          className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-[10px] font-semibold transition focus:outline-none focus:ring-2 ${
            isInitialFailure
              ? "border-red-400/30 bg-red-400/10 text-red-200 hover:bg-red-400/20 focus:ring-red-300/40"
              : "border-slate-700 bg-slate-800/70 text-slate-200 hover:border-red-400/30 hover:bg-red-400/10 hover:text-red-200 focus:ring-red-300/40"
          }`}
        >
          <Siren aria-hidden="true" className="h-3.5 w-3.5" />
          {isInitialFailure ? "Restore Outage" : "Trigger Outage"}
        </button>
        <button
          type="button"
          onClick={() => onToggleMitigation(node.id)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.05] px-3 py-2 text-[10px] font-semibold text-emerald-200 transition hover:bg-emerald-400/10 focus:outline-none focus:ring-2 focus:ring-emerald-300/40"
        >
          <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
          {isMitigated ? "Disable Backup Mitigation" : "Toggle Backup Mitigation"}
        </button>
      </div>
    </section>
  );
}
