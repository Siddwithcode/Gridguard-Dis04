import { memo, useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
} from "@xyflow/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Droplets,
  HeartPulse,
  Lightbulb,
  RadioTower,
  ShieldCheck,
  TrainFront,
  X,
  Zap,
} from "lucide-react";

const categoryStyles = {
  Power: {
    Icon: Zap,
    icon: "text-amber-300",
    badge: "border-amber-400/20 bg-amber-400/10 text-amber-200",
  },
  Water: {
    Icon: Droplets,
    icon: "text-cyan-300",
    badge: "border-cyan-400/20 bg-cyan-400/10 text-cyan-200",
  },
  Telecom: {
    Icon: RadioTower,
    icon: "text-violet-300",
    badge: "border-violet-400/20 bg-violet-400/10 text-violet-200",
  },
  Transport: {
    Icon: TrainFront,
    icon: "text-emerald-300",
    badge: "border-emerald-400/20 bg-emerald-400/10 text-emerald-200",
  },
  Emergency: {
    Icon: HeartPulse,
    icon: "text-rose-300",
    badge: "border-rose-400/20 bg-rose-400/10 text-rose-200",
  },
};

const statusColors = {
  OPERATIONAL: "#34d399",
  DEGRADED: "#fbbf24",
  FAILED: "#f87171",
};

const numberFormatter = new Intl.NumberFormat("en-US", { notation: "compact" });

export const InfrastructureNode = memo(function InfrastructureNode({ id, data }) {
  const { Icon, icon, badge } = categoryStyles[data.category] || categoryStyles.Power;
  const isFailed = data.status === "FAILED";
  const isDegraded = data.status === "DEGRADED";
  const statusBorder = isFailed
    ? "border-red-500/80 shadow-[0_0_24px_rgba(239,68,68,0.28)]"
    : isDegraded
      ? "border-amber-400/70 shadow-[0_0_18px_rgba(251,191,36,0.14)]"
      : "border-slate-700/90";
  const pulseAnimation = isFailed
    ? {
        boxShadow: [
          "0 0 12px rgba(239, 68, 68, 0.18)",
          "0 0 24px rgba(239, 68, 68, 0.38)",
          "0 0 12px rgba(239, 68, 68, 0.18)",
        ],
      }
    : { boxShadow: "0 12px 32px rgba(0, 0, 0, 0.24)" };

  return (
    <motion.div
      animate={pulseAnimation}
      transition={
        isFailed
          ? { duration: 2.2, repeat: Infinity, ease: "easeInOut" }
          : { duration: 0.2 }
      }
      whileHover={{ scale: 1.03 }}
      className={`relative w-[224px] rounded-xl border bg-slate-950/95 p-2.5 backdrop-blur-md transition-colors ${
        statusBorder
      } ${
        data.selected
          ? "ring-2 ring-cyan-300/70 ring-offset-2 ring-offset-slate-950"
          : ""
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-2 !border-slate-500 !bg-slate-900"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-2 !border-slate-500 !bg-slate-900"
      />

      <div className="flex items-start gap-2">
        <div className={`rounded-lg border p-1.5 ${badge}`}>
          <Icon aria-hidden="true" className={`h-4 w-4 ${icon}`} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            {data.category}
          </p>
          <p className="line-clamp-2 min-h-8 text-[11px] font-semibold leading-4 text-slate-100">
            {data.name}
          </p>
        </div>
        <span
          aria-label={`Status: ${data.status.toLowerCase()}`}
          title={data.status}
          className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
            isFailed
              ? "animate-pulse bg-red-400 shadow-[0_0_10px_rgba(248,113,113,0.9)]"
              : isDegraded
                ? "bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.6)]"
                : "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.45)]"
          }`}
        />
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="truncate text-[10px] text-slate-400">
          <span className="font-medium text-slate-200">
            {numberFormatter.format(data.populationServed)}
          </span>{" "}
          served
        </span>
        <span className="shrink-0 rounded-md border border-slate-700/80 bg-slate-900 px-1.5 py-0.5 text-[9px] text-slate-400">
          {data.backupHours > 0 ? `${data.backupHours}h Backup` : "No Backup"}
        </span>
      </div>

      <div className="mt-2 flex min-h-5 items-center justify-between gap-1">
        {isFailed ? (
          <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[9px] font-bold tracking-wide text-red-300">
            WAVE {data.state.wave ?? 0}
          </span>
        ) : isDegraded ? (
          <span className="max-w-[130px] truncate rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[9px] font-semibold text-amber-200">
            {data.state.hoursUntilFailure !== null
              ? `ON BACKUP (${data.state.hoursUntilFailure}h left)`
              : "DEGRADED"}
          </span>
        ) : (
          <span className="text-[9px] font-medium text-emerald-300">OPERATIONAL</span>
        )}
        {data.isMitigated && (
          <span
            title="Mitigated: +12 backup hours"
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[8px] font-medium text-emerald-300"
          >
            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
            Mitigated +12h
          </span>
        )}
      </div>

      <div className="mt-2 flex gap-1.5 border-t border-slate-800/90 pt-2">
        <button
          type="button"
          className="nodrag nopan flex-1 rounded-md border border-red-400/20 bg-red-400/5 px-1.5 py-1 text-[9px] font-semibold text-red-200 transition hover:border-red-400/50 hover:bg-red-400/15 focus:outline-none focus:ring-1 focus:ring-red-300/60"
          aria-label={`${data.isInitialFailure ? "Clear" : "Set"} outage trigger for ${data.name}`}
          onClick={(event) => {
            event.stopPropagation();
            data.onToggleOutage(id);
          }}
        >
          {data.isInitialFailure ? "Clear Trigger" : "Toggle Outage"}
        </button>
        <button
          type="button"
          className="nodrag nopan inline-flex items-center justify-center gap-1 rounded-md border border-emerald-400/20 bg-emerald-400/5 px-1.5 py-1 text-[9px] font-semibold text-emerald-200 transition hover:border-emerald-400/50 hover:bg-emerald-400/15 focus:outline-none focus:ring-1 focus:ring-emerald-300/60"
          aria-label={`${data.isMitigated ? "Remove mitigation from" : "Mitigate"} ${data.name}`}
          onClick={(event) => {
            event.stopPropagation();
            data.onToggleMitigation(id);
          }}
        >
          <ShieldCheck aria-hidden="true" className="h-3 w-3" />
          {data.isMitigated ? "Mitigated" : "Mitigate"}
        </button>
      </div>
    </motion.div>
  );
});

const nodeTypes = { infrastructure: InfrastructureNode };

function getNodeColor(node) {
  return statusColors[node.data?.status] || statusColors.OPERATIONAL;
}

export default function GraphCanvas({
  nodes,
  edges,
  nodeStates,
  activeCascadeEdgeIds,
  initialFailedIds,
  mitigatedNodeIds,
  selectedNodeId,
  showIntroHint,
  onDismissIntroHint,
  onSelectNode,
  onToggleOutage,
  onToggleMitigation,
}) {
  const flowNodes = useMemo(
    () =>
      nodes.map((node) => {
        const state = nodeStates[node.id];
        return {
          id: node.id,
          type: "infrastructure",
          position: node.position,
          initialWidth: 224,
          initialHeight: 160,
          data: {
            ...node,
            state,
            status: state.status,
            selected: selectedNodeId === node.id,
            isInitialFailure: initialFailedIds.includes(node.id),
            isMitigated: mitigatedNodeIds.includes(node.id),
            onToggleOutage,
            onToggleMitigation,
          },
        };
      }),
    [
      nodes,
      nodeStates,
      initialFailedIds,
      mitigatedNodeIds,
      selectedNodeId,
      onToggleOutage,
      onToggleMitigation,
    ],
  );

  const activeEdges = useMemo(() => new Set(activeCascadeEdgeIds), [activeCascadeEdgeIds]);
  const flowEdges = useMemo(
    () =>
      edges.map((edge) => {
        const isActive = activeEdges.has(edge.id);
        const color = isActive
          ? edge.dependencyType === "CRITICAL"
            ? "#ef4444"
            : "#f59e0b"
          : "#475569";

        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          type: "smoothstep",
          label: isActive ? edge.label : undefined,
          animated: isActive,
          className: isActive ? "cascade-edge-active" : "",
          style: {
            stroke: color,
            strokeWidth: isActive ? 2.8 : 1.25,
            filter: isActive ? `drop-shadow(0 0 5px ${color}88)` : "none",
          },
          markerEnd: { type: MarkerType.ArrowClosed, color },
          labelStyle: {
            fill: isActive ? color : "#94a3b8",
            fontSize: 9,
            fontWeight: isActive ? 600 : 400,
          },
          labelBgStyle: { fill: "#0b1220", fillOpacity: 0.92 },
          labelBgPadding: [4, 2],
          labelBgBorderRadius: 4,
        };
      }),
    [edges, activeEdges],
  );

  return (
    <div className="relative h-full min-h-0 w-full overflow-hidden rounded-xl bg-[#090D16]">
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => onSelectNode(node.id)}
        onPaneClick={() => onSelectNode(null)}
        fitView
        fitViewOptions={{ padding: 0.16, minZoom: 0.4, maxZoom: 1.1 }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        minZoom={0.3}
        maxZoom={1.5}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#263244"
        />
        <Controls
          position="top-right"
          showInteractive={false}
          className="!overflow-hidden !rounded-lg !border !border-slate-700 !bg-slate-900/95 !shadow-xl"
        />
        <MiniMap
          position="bottom-left"
          nodeColor={getNodeColor}
          nodeStrokeWidth={3}
          maskColor="rgba(2, 6, 23, 0.62)"
          className="!border !border-slate-700 !bg-slate-900/95"
          style={{ width: 130, height: 82, left: 18, bottom: 148 }}
        />
      </ReactFlow>

      <AnimatePresence>
        {showIntroHint && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            role="status"
            className="absolute left-1/2 top-3 z-20 flex max-w-[calc(100%-5rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-cyan-400/25 bg-slate-950/90 py-2 pl-3 pr-2 text-[9px] font-medium text-cyan-100 shadow-[0_8px_30px_rgba(0,0,0,0.35)] backdrop-blur-md sm:text-[10px]"
          >
            <Lightbulb aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
            <span className="min-w-0 flex-1 truncate">
              Click a node and choose Toggle Outage, or select a preset to simulate cascading failures.
            </span>
            <button
              type="button"
              onClick={onDismissIntroHint}
              className="shrink-0 rounded-full p-1 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
              aria-label="Dismiss demo hint"
            >
              <X aria-hidden="true" className="h-3 w-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="pointer-events-none absolute bottom-4 left-4 z-10 rounded-xl border border-slate-700/80 bg-slate-950/90 p-3 shadow-xl backdrop-blur-md">
        <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-400">
          Network legend
        </p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[9px] text-slate-300">
          <span className="flex items-center gap-1.5">
            <i className="h-2 w-2 rounded-full bg-emerald-400" /> Operational
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-2 w-2 rounded-full bg-amber-300" /> Degraded
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-2 w-2 rounded-full bg-red-400 shadow-[0_0_7px_rgba(248,113,113,0.8)]" /> Failed
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-0 w-4 border-t-2 border-dashed border-red-400" /> Critical
          </span>
          <span className="col-span-2 flex items-center gap-1.5">
            <i className="h-0 w-4 border-t-2 border-dashed border-amber-400" /> Degraded dependency
          </span>
        </div>
      </div>
    </div>
  );
}
