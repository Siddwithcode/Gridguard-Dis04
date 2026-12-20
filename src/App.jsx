import { useCallback, useEffect, useMemo, useState } from "react";
import { GitBranch, PanelLeftOpen, PanelRightOpen, Radio } from "lucide-react";
import Header from "./components/Header.jsx";
import GraphCanvas from "./components/GraphCanvas.jsx";
import AnalyticsPanel from "./components/AnalyticsPanel.jsx";
import ControlSidebar from "./components/ControlSidebar.jsx";
import cityGraph, { edges, nodes, scenarios } from "./data/cityGraph.js";
import {
  compareMitigationImpact,
  computeCriticalNodes,
  simulateCascade,
} from "./engine/cascadeEngine.js";

const MITIGATION_LABELS = {
  "power-north-generation": "Turbine Retrofit · North Generation",
  "power-central-substation": "Redundant Transformer · Central Grid",
  "water-primary-treatment": "Backup Treatment Capacity · Water Plant",
  "telecom-core-exchange": "Redundant Fiber · Core Exchange",
  "emergency-central-hospital": "Backup Generator · Central Hospital",
};

export default function App() {
  const [isWideLayout, setIsWideLayout] = useState(() =>
    window.matchMedia("(min-width: 1280px)").matches,
  );
  const [initialFailedIds, setInitialFailedIds] = useState([]);
  const [elapsedHours, setElapsedHours] = useState(0);
  const [mitigatedNodeIds, setMitigatedNodeIds] = useState([]);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [selectedScenarioId, setSelectedScenarioId] = useState("");
  const [customOutageLabel, setCustomOutageLabel] = useState("");
  const [showIntroHint, setShowIntroHint] = useState(true);
  const [activeTab, setActiveTab] = useState("impact");
  const [controlsOpen, setControlsOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1280px)");
    const updateLayout = () => setIsWideLayout(mediaQuery.matches);
    mediaQuery.addEventListener("change", updateLayout);
    return () => mediaQuery.removeEventListener("change", updateLayout);
  }, []);

  const simulation = useMemo(
    () =>
      simulateCascade(nodes, edges, initialFailedIds, elapsedHours, mitigatedNodeIds),
    [initialFailedIds, elapsedHours, mitigatedNodeIds],
  );
  const criticalNodes = useMemo(() => computeCriticalNodes(nodes, edges), []);
  const mitigationOptions = useMemo(() => {
    const optionIds = [
      ...criticalNodes.slice(0, 4).map((node) => node.id),
      "emergency-central-hospital",
    ];
    return [...new Set(optionIds)]
      .map((id) => nodes.find((node) => node.id === id))
      .filter(Boolean)
      .map((node) => ({
        node,
        label: MITIGATION_LABELS[node.id] || node.mitigationCost,
      }));
  }, [criticalNodes]);
  const mitigationImpact = useMemo(
    () =>
      compareMitigationImpact(
        nodes,
        edges,
        initialFailedIds,
        elapsedHours,
        mitigatedNodeIds,
      ),
    [initialFailedIds, elapsedHours, mitigatedNodeIds],
  );

  const selectedNode = nodes.find((node) => node.id === selectedNodeId) || null;
  const selectedState = selectedNode ? simulation.nodeStates[selectedNode.id] : null;
  const isSevereFailure = simulation.metrics.failedCount / nodes.length > 0.3;

  const resetGrid = useCallback(() => {
    setInitialFailedIds([]);
    setElapsedHours(0);
    setMitigatedNodeIds([]);
    setSelectedNodeId(null);
    setSelectedScenarioId("");
    setCustomOutageLabel("");
    setActiveTab("impact");
    setControlsOpen(false);
    setAnalyticsOpen(false);
  }, []);

  const toggleOutage = useCallback((nodeId) => {
    setInitialFailedIds((current) =>
      current.includes(nodeId)
        ? current.filter((id) => id !== nodeId)
        : [...current, nodeId],
    );
    setSelectedScenarioId("");
    setCustomOutageLabel("");
    setShowIntroHint(false);
  }, []);

  const toggleMitigation = useCallback((nodeId) => {
    setMitigatedNodeIds((current) =>
      current.includes(nodeId)
        ? current.filter((id) => id !== nodeId)
        : [...current, nodeId],
    );
  }, []);

  const handleSelectScenario = useCallback((scenario) => {
    setSelectedScenarioId(scenario.id);
    setCustomOutageLabel("");
    setInitialFailedIds([...scenario.failedNodeIds]);
    setElapsedHours(0);
    setActiveTab("impact");
    setControlsOpen(false);
    setShowIntroHint(false);
  }, []);

  const handleNodeSelect = useCallback((nodeId) => {
    setSelectedNodeId(nodeId);
    setShowIntroHint(false);
    if (nodeId) {
      setActiveTab("inspector");
      setControlsOpen(false);
      setAnalyticsOpen(true);
    }
  }, []);

  const simulateNodeFailure = useCallback((nodeId) => {
    setInitialFailedIds([nodeId]);
    setElapsedHours(0);
    setSelectedScenarioId("");
    setCustomOutageLabel("");
    setActiveTab("impact");
    setAnalyticsOpen(false);
  }, []);

  const registerCustomOutage = useCallback((nodeId, label) => {
    setInitialFailedIds((current) =>
      current.includes(nodeId) ? current : [...current, nodeId],
    );
    setSelectedScenarioId("");
    setCustomOutageLabel(label);
    setShowIntroHint(false);
    setActiveTab("impact");
    setControlsOpen(false);
    setAnalyticsOpen(true);
  }, []);

  const exportImpactReport = useCallback(() => {
    const failedNodes = nodes.filter(
      (node) => simulation.nodeStates[node.id].status === "FAILED",
    );
    const degradedNodes = nodes.filter(
      (node) => simulation.nodeStates[node.id].status === "DEGRADED",
    );
    const waveGroups = new Map();
    for (const node of nodes) {
      const state = simulation.nodeStates[node.id];
      if (state.status === "OPERATIONAL") continue;
      const wave = state.wave ?? 0;
      if (!waveGroups.has(wave)) waveGroups.set(wave, []);
      waveGroups.get(wave).push({
        id: node.id,
        name: node.name,
        category: node.category,
        status: state.status,
      });
    }

    const activeScenario = scenarios.find(
      (scenario) => scenario.id === selectedScenarioId,
    );
    const report = {
      reportTitle: "GridGuard — DIS04 Simulation Impact Report",
      disclaimer: "SIMULATION ONLY — Not for live emergency guidance",
      city: cityGraph.cityName,
      dataSource: "100% synthetic fictional city data; no live utility feeds",
      scenario:
        activeScenario?.name ||
        customOutageLabel ||
        (initialFailedIds.length ? "Custom simulated outage" : "No active outage"),
      exportedAt: new Date().toISOString(),
      elapsedHours,
      initialFailureTriggers: initialFailedIds.map((id) => {
        const node = nodes.find((item) => item.id === id);
        return node ? { id: node.id, name: node.name, category: node.category } : { id };
      }),
      summary: simulation.metrics,
      failedNodes: failedNodes.map((node) => ({
        id: node.id,
        name: node.name,
        category: node.category,
        populationServed: node.populationServed,
        wave: simulation.nodeStates[node.id].wave,
      })),
      degradedNodes: degradedNodes.map((node) => ({
        id: node.id,
        name: node.name,
        category: node.category,
        populationServed: node.populationServed,
        wave: simulation.nodeStates[node.id].wave,
        hoursUntilFailure: simulation.nodeStates[node.id].hoursUntilFailure,
      })),
      waveBreakdown: [...waveGroups.entries()]
        .sort(([left], [right]) => left - right)
        .map(([wave, impactedNodes]) => ({ wave, impactedNodes })),
      mitigatedNodes: mitigatedNodeIds.map((id) => {
        const node = nodes.find((item) => item.id === id);
        return node ? { id: node.id, name: node.name } : { id };
      }),
      mitigationImpact,
      topCriticalNodes: criticalNodes.slice(0, 5).map((node, index) => ({
        rank: index + 1,
        id: node.id,
        name: node.name,
        category: node.category,
        criticalityScore: node.criticalityScore,
        downstreamFailedCount: node.downstreamFailedCount,
        totalPopulationAffected: node.totalPopulationAffected,
      })),
    };

    const reportJson = JSON.stringify(report, null, 2);
    const reportUrl = URL.createObjectURL(
      new Blob([reportJson], { type: "application/json" }),
    );
    const anchor = document.createElement("a");
    anchor.href = reportUrl;
    anchor.download = "gridguard-impact-report.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(reportUrl), 1000);
  }, [
    criticalNodes,
    customOutageLabel,
    elapsedHours,
    initialFailedIds,
    mitigationImpact,
    mitigatedNodeIds,
    simulation,
    selectedScenarioId,
  ]);

  const mitigationNodeSet = new Set(mitigatedNodeIds);

  return (
    <div className="flex h-screen min-h-0 flex-col overflow-hidden bg-[#090D16] text-slate-100">
      <Header onReset={resetGrid} onExport={exportImpactReport} />
      <main className="relative grid min-h-0 flex-1 grid-cols-1 overflow-hidden xl:grid-cols-[minmax(230px,270px)_minmax(0,1fr)_minmax(310px,360px)] 2xl:grid-cols-[290px_minmax(0,1fr)_380px]">
        {(controlsOpen || analyticsOpen) && (
          <button
            type="button"
            className="absolute inset-0 z-20 bg-slate-950/65 backdrop-blur-[1px] xl:hidden"
            onClick={() => {
              setControlsOpen(false);
              setAnalyticsOpen(false);
            }}
            aria-label="Close dashboard panel"
          />
        )}

        {(isWideLayout || controlsOpen) && (
          <div
            className={`h-full min-h-0 ${
              isWideLayout
                ? "relative"
                : "absolute inset-y-0 left-0 z-30 w-[min(88vw,330px)] shadow-2xl"
            }`}
          >
            <ControlSidebar
              nodes={nodes}
              scenarios={scenarios}
              selectedScenarioId={selectedScenarioId}
              initialFailedIds={initialFailedIds}
              elapsedHours={elapsedHours}
              setElapsedHours={setElapsedHours}
              mitigatedNodeIds={mitigatedNodeIds}
              mitigationOptions={mitigationOptions}
              mitigationImpact={mitigationImpact}
              onSelectScenario={handleSelectScenario}
              onToggleMitigation={toggleMitigation}
              onRegisterOutage={registerCustomOutage}
              onClose={() => setControlsOpen(false)}
            />
          </div>
        )}

        <section className="flex min-h-0 min-w-0 flex-col bg-[#090D16]">
          <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-slate-800/80 px-3 sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setAnalyticsOpen(false);
                  setControlsOpen((open) => !open);
                }}
                className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 transition hover:border-cyan-400/30 hover:text-cyan-200 xl:hidden"
                aria-label="Open control sidebar"
              >
                <PanelLeftOpen aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                <GitBranch aria-hidden="true" className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-[11px] font-semibold text-slate-100">
                  {cityGraph.cityName} · Infrastructure graph
                </h1>
                <p className="truncate text-[8px] uppercase tracking-[0.12em] text-slate-600">
                  Directed dependency topology
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-[9px] text-slate-500">
              <span>{nodes.length} nodes</span>
              <span className="text-slate-700">/</span>
              <span>{edges.length} edges</span>
              <span
                className={`ml-1 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 transition-colors ${
                  isSevereFailure
                    ? "animate-pulse bg-red-500/15 text-red-200 shadow-[0_0_16px_rgba(239,68,68,0.2)]"
                    : initialFailedIds.length
                      ? "text-amber-200"
                      : "text-emerald-300"
                }`}
              >
                <Radio aria-hidden="true" className="h-3 w-3" />
                {isSevereFailure
                  ? `GRID ALERT · ${simulation.metrics.failedCount}/${nodes.length} FAILED`
                  : initialFailedIds.length
                    ? "SIM ACTIVE"
                    : "GRID READY"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setControlsOpen(false);
                  setAnalyticsOpen((open) => !open);
                }}
                className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 transition hover:border-cyan-400/30 hover:text-cyan-200 xl:hidden"
                aria-label="Open analytics panel"
              >
                <PanelRightOpen aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 p-1.5">
            <GraphCanvas
              nodes={nodes}
              edges={edges}
              nodeStates={simulation.nodeStates}
              activeCascadeEdgeIds={simulation.activeCascadeEdgeIds}
              initialFailedIds={initialFailedIds}
              mitigatedNodeIds={mitigatedNodeIds}
              selectedNodeId={selectedNodeId}
              showIntroHint={showIntroHint && simulation.metrics.failedCount === 0 && simulation.metrics.degradedCount === 0}
              onDismissIntroHint={() => setShowIntroHint(false)}
              onSelectNode={handleNodeSelect}
              onToggleOutage={toggleOutage}
              onToggleMitigation={toggleMitigation}
            />
          </div>
          <div className="flex h-6 shrink-0 items-center justify-center border-t border-slate-800/70 text-[8px] text-slate-600">
            Synthetic city model · No live infrastructure feeds
          </div>
        </section>

        {(isWideLayout || analyticsOpen) && (
          <div
            className={`h-full min-h-0 ${
              isWideLayout
                ? "relative"
                : "absolute inset-y-0 right-0 z-30 w-[min(92vw,380px)] shadow-2xl"
            }`}
          >
            <AnalyticsPanel
              metrics={simulation.metrics}
              timelineData={simulation.timelineData}
              elapsedHours={elapsedHours}
              nodes={nodes}
              nodeStates={simulation.nodeStates}
              initialFailedIds={initialFailedIds}
              criticalNodes={criticalNodes}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              onSimulateFailure={simulateNodeFailure}
              selectedNode={selectedNode}
              selectedState={selectedState}
              isInitialFailure={selectedNode ? initialFailedIds.includes(selectedNode.id) : false}
              isMitigated={selectedNode ? mitigationNodeSet.has(selectedNode.id) : false}
              mitigatedNodeIds={mitigatedNodeIds}
              onToggleOutage={toggleOutage}
              onToggleMitigation={toggleMitigation}
              onCloseInspector={() => {
                setSelectedNodeId(null);
                setActiveTab("impact");
              }}
              onClose={() => setAnalyticsOpen(false)}
              edges={edges}
            />
          </div>
        )}
      </main>
    </div>
  );
}
