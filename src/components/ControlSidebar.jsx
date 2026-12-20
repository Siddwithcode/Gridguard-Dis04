import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Clock3,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  Siren,
  Wind,
  Waves,
  X,
  Zap,
} from "lucide-react";

const scenarioIcons = [Wind, Waves, Activity];

function formatPopulation(value) {
  return new Intl.NumberFormat("en-US").format(value);
}

export default function ControlSidebar({
  nodes,
  scenarios,
  selectedScenarioId,
  initialFailedIds,
  elapsedHours,
  setElapsedHours,
  mitigatedNodeIds,
  mitigationOptions,
  mitigationImpact,
  onSelectScenario,
  onToggleMitigation,
  onRegisterOutage,
  onClose,
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isOutageModalOpen, setIsOutageModalOpen] = useState(false);
  const [customNodeId, setCustomNodeId] = useState("");
  const [customOutageLabel, setCustomOutageLabel] = useState("");

  useEffect(() => {
    if (!isPlaying) return undefined;
    if (elapsedHours >= 24) {
      setIsPlaying(false);
      return undefined;
    }

    const timerId = window.setTimeout(
      () => setElapsedHours((currentHour) => Math.min(currentHour + 1, 24)),
      900,
    );
    return () => window.clearTimeout(timerId);
  }, [elapsedHours, isPlaying, setElapsedHours]);

  const handleScenarioSelect = (scenario) => {
    setIsPlaying(false);
    onSelectScenario(scenario);
  };

  const togglePlayback = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (elapsedHours >= 24) setElapsedHours(0);
    setIsPlaying(true);
  };

  const triggerNames = initialFailedIds
    .map((id) => nodes.find((node) => node.id === id)?.name)
    .filter(Boolean);
  const availableNodes = nodes.filter((node) => !initialFailedIds.includes(node.id));

  const openOutageModal = () => {
    setCustomNodeId(availableNodes[0]?.id || "");
    setCustomOutageLabel("");
    setIsOutageModalOpen(true);
  };

  const registerOutage = (event) => {
    event.preventDefault();
    if (!customNodeId || !customOutageLabel.trim()) return;
    onRegisterOutage(customNodeId, customOutageLabel.trim());
    setIsOutageModalOpen(false);
  };

  return (
    <aside className="panel-scroll h-full min-h-0 overflow-y-auto border-r border-slate-800 bg-slate-950/45">
      <div className="space-y-5 p-4">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-cyan-300">
                Command controls
              </p>
              <h2 className="mt-1 text-sm font-semibold text-slate-100">Disaster scenarios</h2>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-[9px] text-slate-500">
                {scenarios.length} presets
              </span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-100 xl:hidden"
                aria-label="Close control sidebar"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {scenarios.map((scenario, index) => {
              const ScenarioIcon = scenarioIcons[index % scenarioIcons.length];
              const isSelected = selectedScenarioId === scenario.id;
              const affectedNames = scenario.failedNodeIds
                .map((id) => nodes.find((node) => node.id === id)?.name)
                .filter(Boolean);

              return (
                <motion.button
                  key={scenario.id}
                  type="button"
                  whileHover={{ y: -2, borderColor: "rgba(56, 189, 248, 0.45)" }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => handleScenarioSelect(scenario)}
                  aria-pressed={isSelected}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    isSelected
                      ? "border-cyan-400/45 bg-cyan-400/[0.08] shadow-[0_0_22px_rgba(34,211,238,0.07)]"
                      : "border-slate-800 bg-slate-900/65 hover:bg-slate-900"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                        isSelected
                          ? "border-cyan-400/25 bg-cyan-400/10 text-cyan-200"
                          : "border-slate-700 bg-slate-950 text-slate-400"
                      }`}
                    >
                      <ScenarioIcon aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold leading-4 text-slate-100">
                        {scenario.name}
                      </span>
                      <span className="mt-1 block line-clamp-2 text-[10px] leading-4 text-slate-500">
                        {scenario.description}
                      </span>
                      <span className="mt-2 block text-[9px] font-medium text-slate-400">
                        Trigger: {affectedNames.join(" + ")}
                      </span>
                    </span>
                    <span
                      className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                        isSelected ? "bg-cyan-300 shadow-[0_0_8px_#67e8f9]" : "bg-slate-700"
                      }`}
                    />
                  </div>
                </motion.button>
              );
            })}
          </div>
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.985 }}
            onClick={openOutageModal}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/25 bg-cyan-400/[0.06] px-3 py-2.5 text-[10px] font-semibold text-cyan-200 transition hover:border-cyan-300/45 hover:bg-cyan-400/10 focus:outline-none focus:ring-2 focus:ring-cyan-300/40"
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Register Custom Outage
          </motion.button>
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-900/65 p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                Time after impact
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-100">
                <Clock3 className="h-3.5 w-3.5 text-cyan-300" />
                {elapsedHours}h
              </p>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={togglePlayback}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[10px] font-semibold transition ${
                isPlaying
                  ? "border-amber-400/30 bg-amber-400/10 text-amber-200"
                  : "border-cyan-400/25 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/15"
              }`}
              aria-label={isPlaying ? "Pause timeline" : "Play timeline"}
            >
              {isPlaying ? (
                <>
                  <Pause aria-hidden="true" className="h-3.5 w-3.5" /> Pause
                </>
              ) : (
                <>
                  <Play aria-hidden="true" className="h-3.5 w-3.5" /> Play
                </>
              )}
            </motion.button>
          </div>

          <input
            aria-label="Time after impact in hours"
            type="range"
            min="0"
            max="24"
            step="1"
            value={elapsedHours}
            onChange={(event) => {
              setIsPlaying(false);
              setElapsedHours(Number(event.target.value));
            }}
            className="mt-4 h-2 w-full cursor-pointer accent-cyan-400"
          />
          <div className="mt-1 flex justify-between text-[9px] text-slate-600">
            {[0, 6, 12, 18, 24].map((hour) => (
              <span key={hour}>{hour}h</span>
            ))}
          </div>
          <p className="mt-3 text-[10px] leading-4 text-slate-500">
            Playback advances one simulated hour at a time; backup delays and cascade waves update
            on the graph.
          </p>
          {triggerNames.length > 0 && (
            <p className="mt-2 truncate text-[9px] text-cyan-200/80" title={triggerNames.join(", ")}>
              {triggerNames.length} active outage trigger{triggerNames.length === 1 ? "" : "s"}
            </p>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck aria-hidden="true" className="h-4 w-4 text-emerald-300" />
            <div>
              <h2 className="text-xs font-semibold text-slate-100">What-if mitigation</h2>
              <p className="text-[9px] text-slate-500">Each toggle adds 12 backup hours</p>
            </div>
          </div>

          <div className="space-y-2">
            {mitigationOptions.map(({ node, label }) => {
              const enabled = mitigatedNodeIds.includes(node.id);
              return (
                <div
                  key={node.id}
                  className={`rounded-xl border p-2.5 transition-colors ${
                    enabled
                      ? "border-emerald-400/30 bg-emerald-400/[0.06]"
                      : "border-slate-800 bg-slate-900/55"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-semibold text-slate-200">{label}</p>
                      <p className="mt-0.5 truncate text-[9px] text-slate-500">
                        {node.mitigationCost}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={`${enabled ? "Disable" : "Enable"} mitigation: ${label}`}
                      onClick={() => onToggleMitigation(node.id)}
                      className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-300/40 ${
                        enabled
                          ? "border-emerald-400/40 bg-emerald-500/60"
                          : "border-slate-700 bg-slate-800"
                      }`}
                    >
                      <motion.span
                        animate={{ x: enabled ? 15 : 2 }}
                        transition={{ type: "spring", stiffness: 500, damping: 32 }}
                        className="absolute left-0 top-[2px] h-3.5 w-3.5 rounded-full bg-white shadow"
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <AnimatePresence initial={false}>
            {initialFailedIds.length > 0 && mitigatedNodeIds.length > 0 && (
              <motion.div
                key={`${mitigationImpact.populationSaved}-${mitigationImpact.nodesSaved}-${elapsedHours}`}
                initial={{ opacity: 0, y: 8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: 8, height: 0 }}
                className="mt-3 overflow-hidden"
              >
                <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.08] p-3 shadow-[0_0_22px_rgba(52,211,153,0.08)]">
                  <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-emerald-300">
                    <Zap aria-hidden="true" className="h-3 w-3" />
                    Mitigation impact at +{elapsedHours}h
                  </p>
                  <p className="mt-1.5 text-[10px] leading-4 text-emerald-100">
                    Mitigation saves{" "}
                    <strong>{formatPopulation(mitigationImpact.populationSaved)}</strong> residents
                    &amp; prevents <strong>{mitigationImpact.nodesSaved}</strong> downstream
                    failure{mitigationImpact.nodesSaved === 1 ? "" : "s"}.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <div className="rounded-lg border border-slate-800/80 bg-slate-900/40 p-2.5 text-[9px] leading-4 text-slate-600">
          Synthetic scenario data only. No live utility feeds or emergency guidance.
        </div>
      </div>

        {isOutageModalOpen &&
          createPortal(
            <AnimatePresence>
              <motion.div
                key="custom-outage-modal"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) setIsOutageModalOpen(false);
                }}
              >
                <motion.form
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={registerOutage}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="custom-outage-title"
                  className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-[0_24px_90px_rgba(0,0,0,0.65)]"
                >
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-400/25 bg-red-400/10 text-red-300">
                        <Siren aria-hidden="true" className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 id="custom-outage-title" className="text-sm font-semibold text-slate-100">
                          Register Custom Outage
                        </h2>
                        <p className="mt-1 text-[10px] leading-4 text-slate-500">
                          Add a fictional node failure to the active simulation.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsOutageModalOpen(false)}
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-slate-100"
                      aria-label="Close custom outage dialog"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <label className="mb-4 block">
                    <span className="mb-1.5 block text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Outage label
                    </span>
                    <input
                      autoFocus
                      required
                      maxLength={80}
                      value={customOutageLabel}
                      onChange={(event) => setCustomOutageLabel(event.target.value)}
                      placeholder="e.g. East district equipment outage"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-cyan-400/50 focus:ring-2 focus:ring-cyan-400/10"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Infrastructure node
                    </span>
                    <select
                      required
                      value={customNodeId}
                      onChange={(event) => setCustomNodeId(event.target.value)}
                      disabled={availableNodes.length === 0}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-slate-100 outline-none focus:border-cyan-400/50 focus:ring-2 focus:ring-cyan-400/10 disabled:opacity-50"
                    >
                      {availableNodes.length === 0 ? (
                        <option value="">All nodes are already triggers</option>
                      ) : (
                        availableNodes.map((node) => (
                          <option key={node.id} value={node.id}>
                            {node.name} · {node.category}
                          </option>
                        ))
                      )}
                    </select>
                  </label>

                  <div className="mt-4 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-2.5 text-[9px] leading-4 text-amber-100/70">
                    This registers a simulated failure only; no live infrastructure is connected.
                  </div>

                  <div className="mt-5 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsOutageModalOpen(false)}
                      className="rounded-lg border border-slate-700 px-3 py-2 text-[10px] font-medium text-slate-300 transition hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!customNodeId || !customOutageLabel.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[10px] font-semibold text-red-200 transition hover:bg-red-400/15 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Siren aria-hidden="true" className="h-3 w-3" />
                      Register Outage
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            </AnimatePresence>,
            document.body,
          )}
    </aside>
  );
}
