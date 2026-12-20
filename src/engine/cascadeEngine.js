const STATUS_RANK = {
  OPERATIONAL: 0,
  DEGRADED: 1,
  FAILED: 2,
};

const TIMELINE_HOURS = [0, 2, 4, 6, 8, 12, 18, 24];

function getPopulation(node) {
  return Number.isFinite(node.populationServed) ? node.populationServed : 0;
}

function getEffectiveBackupHours(node, mitigatedNodeIds) {
  const backupHours = Number.isFinite(node.backupHours) ? node.backupHours : 0;
  return Math.max(0, backupHours) + (mitigatedNodeIds.has(node.id) ? 12 : 0);
}

function createInitialNodeStates(nodes, mitigatedNodeIds) {
  return Object.fromEntries(
    nodes.map((node) => [
      node.id,
      {
        status: "OPERATIONAL",
        wave: null,
        triggeredBy: null,
        hoursUntilFailure: null,
        effectiveBackupHours: getEffectiveBackupHours(node, mitigatedNodeIds),
      },
    ]),
  );
}

function runCascade(nodes, edges, initialFailedIds, elapsedHours, mitigatedNodeIds) {
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const outgoingEdges = new Map(nodes.map((node) => [node.id, []]));
  const nodeStates = createInitialNodeStates(nodes, mitigatedNodeIds);
  const activeCascadeEdgeIds = new Set();
  const queue = [];
  const processed = new Map();

  for (const edge of edges) {
    if (outgoingEdges.has(edge.source) && nodeById.has(edge.target)) {
      outgoingEdges.get(edge.source).push(edge);
    }
  }

  for (const nodeId of new Set(initialFailedIds)) {
    if (!nodeById.has(nodeId)) continue;

    nodeStates[nodeId] = {
      ...nodeStates[nodeId],
      status: "FAILED",
      wave: 0,
    };
    queue.push(nodeId);
  }

  let queueIndex = 0;
  while (queueIndex < queue.length) {
    const sourceId = queue[queueIndex++];
    const sourceState = nodeStates[sourceId];
    const sourceRank = STATUS_RANK[sourceState.status];
    const lastProcessed = processed.get(sourceId);

    // A node is revisited only when it gains severity or a shorter BFS wave.
    if (
      lastProcessed &&
      (sourceRank < lastProcessed.rank ||
        (sourceRank === lastProcessed.rank && sourceState.wave >= lastProcessed.wave))
    ) {
      continue;
    }
    processed.set(sourceId, { rank: sourceRank, wave: sourceState.wave });

    for (const edge of outgoingEdges.get(sourceId)) {
      const targetState = nodeStates[edge.target];
      const isCriticalFailure =
        sourceState.status === "FAILED" && edge.dependencyType === "CRITICAL";
      const effectiveBackupHours = targetState.effectiveBackupHours;
      const failsAfterBackup =
        isCriticalFailure && elapsedHours >= effectiveBackupHours;
      const nextStatus = failsAfterBackup ? "FAILED" : "DEGRADED";
      const nextRank = STATUS_RANK[nextStatus];
      const targetRank = STATUS_RANK[targetState.status];
      const nextWave = sourceState.wave + 1;
      const hoursUntilFailure =
        isCriticalFailure && !failsAfterBackup
          ? effectiveBackupHours - elapsedHours
          : null;
      const gainsSeverity = nextRank > targetRank;
      const findsShorterWave =
        nextRank === targetRank &&
        targetRank > STATUS_RANK.OPERATIONAL &&
        nextWave < targetState.wave;

      if (gainsSeverity || findsShorterWave) {
        const nextHoursUntilFailure =
          nextStatus === "DEGRADED" &&
          targetState.hoursUntilFailure !== null &&
          (hoursUntilFailure === null ||
            targetState.hoursUntilFailure < hoursUntilFailure)
            ? targetState.hoursUntilFailure
            : hoursUntilFailure;
        nodeStates[edge.target] = {
          ...targetState,
          status: nextStatus,
          wave: nextWave,
          triggeredBy: sourceId,
          hoursUntilFailure: nextHoursUntilFailure,
        };
        queue.push(edge.target);
        activeCascadeEdgeIds.add(edge.id);
      } else if (
        nextRank === targetRank &&
        nextStatus === "DEGRADED" &&
        hoursUntilFailure !== null &&
        (targetState.hoursUntilFailure === null ||
          hoursUntilFailure < targetState.hoursUntilFailure)
      ) {
        // Preserve backup timing if another critical path also reaches this node.
        nodeStates[edge.target] = {
          ...targetState,
          hoursUntilFailure,
        };
        activeCascadeEdgeIds.add(edge.id);
      }

      if (nextRank < targetRank) continue;
      if (nextRank === targetRank && nextWave > targetState.wave) continue;
      if (nextRank === targetRank && nextWave === targetState.wave) {
        activeCascadeEdgeIds.add(edge.id);
      }
    }
  }

  return { nodeStates, activeCascadeEdgeIds: [...activeCascadeEdgeIds] };
}

function getMetrics(nodes, nodeStates) {
  let failedCount = 0;
  let degradedCount = 0;
  let operationalCount = 0;
  let totalPopulationAffected = 0;
  let maxCascadeDepth = 0;

  for (const node of nodes) {
    const state = nodeStates[node.id];
    if (state.status === "FAILED") {
      failedCount += 1;
      totalPopulationAffected += getPopulation(node);
    } else if (state.status === "DEGRADED") {
      degradedCount += 1;
      totalPopulationAffected += getPopulation(node);
    } else {
      operationalCount += 1;
    }

    if (state.status !== "OPERATIONAL") {
      maxCascadeDepth = Math.max(maxCascadeDepth, state.wave);
    }
  }

  return {
    failedCount,
    degradedCount,
    operationalCount,
    totalPopulationAffected,
    maxCascadeDepth,
  };
}

export function simulateCascade(
  nodes,
  edges,
  initialFailedIds,
  elapsedHours = 0,
  mitigatedNodeIds = [],
) {
  const mitigatedIds = new Set(mitigatedNodeIds);
  const { nodeStates, activeCascadeEdgeIds } = runCascade(
    nodes,
    edges,
    initialFailedIds,
    elapsedHours,
    mitigatedIds,
  );
  const metrics = getMetrics(nodes, nodeStates);
  const timelineData = TIMELINE_HOURS.map((hour) => {
    const snapshot = runCascade(nodes, edges, initialFailedIds, hour, mitigatedIds);
    const snapshotMetrics = getMetrics(nodes, snapshot.nodeStates);

    return {
      hour,
      failedCount: snapshotMetrics.failedCount,
      populationAffected: snapshotMetrics.totalPopulationAffected,
    };
  });

  return { nodeStates, activeCascadeEdgeIds, metrics, timelineData };
}

export function computeCriticalNodes(nodes, edges) {
  const totalPopulation = nodes.reduce(
    (population, node) => population + getPopulation(node),
    0,
  );
  const downstreamNodeDenominator = Math.max(nodes.length - 1, 1);
  const rankedNodes = nodes.map((node, index) => {
    const { metrics } = simulateCascade(nodes, edges, [node.id], 12);
    const downstreamFailedCount = Math.max(0, metrics.failedCount - 1);
    const downstreamFailureRatio = downstreamFailedCount / downstreamNodeDenominator;
    const affectedPopulationRatio =
      totalPopulation > 0 ? metrics.totalPopulationAffected / totalPopulation : 0;
    const criticalityScore = Math.round(
      (downstreamFailureRatio * 0.6 + affectedPopulationRatio * 0.4) * 10000,
    ) / 100;

    return {
      ...node,
      criticalityScore,
      downstreamFailedCount,
      totalPopulationAffected: metrics.totalPopulationAffected,
      originalIndex: index,
    };
  });

  return rankedNodes
    .sort(
      (left, right) =>
        right.criticalityScore - left.criticalityScore ||
        left.originalIndex - right.originalIndex,
    )
    .map(({ originalIndex, ...node }) => node);
}

export function compareMitigationImpact(
  nodes,
  edges,
  initialFailedIds,
  elapsedHours,
  mitigatedNodeIds,
) {
  const baseline = simulateCascade(nodes, edges, initialFailedIds, elapsedHours);
  const mitigated = simulateCascade(
    nodes,
    edges,
    initialFailedIds,
    elapsedHours,
    mitigatedNodeIds,
  );
  const failedPopulation = (result) =>
    nodes.reduce(
      (population, node) =>
        population +
        (result.nodeStates[node.id].status === "FAILED" ? getPopulation(node) : 0),
      0,
    );
  const baselineFailedPopulation = failedPopulation(baseline);
  const populationSaved = Math.max(
    0,
    baselineFailedPopulation - failedPopulation(mitigated),
  );

  return {
    nodesSaved: Math.max(0, baseline.metrics.failedCount - mitigated.metrics.failedCount),
    populationSaved,
    riskReductionPercent:
      baselineFailedPopulation > 0
        ? Math.round((populationSaved / baselineFailedPopulation) * 10000) / 100
        : 0,
  };
}

export function getNodeLineage(nodeId, nodes, edges) {
  const nodeIds = new Set(nodes.map(({ id }) => id));
  if (!nodeIds.has(nodeId)) {
    return { dependsOn: [], supports: [] };
  }

  return {
    dependsOn: [
      ...new Set(
        edges
          .filter((edge) => edge.target === nodeId && nodeIds.has(edge.source))
          .map((edge) => edge.source),
      ),
    ],
    supports: [
      ...new Set(
        edges
          .filter((edge) => edge.source === nodeId && nodeIds.has(edge.target))
          .map((edge) => edge.target),
      ),
    ],
  };
}

export function validateCityGraph({ nodes, edges, scenarios = [] }) {
  const errors = [];
  const nodeIds = new Set(nodes.map(({ id }) => id));
  const edgeIds = new Set();
  const connectedNodeIds = new Set();

  if (nodeIds.size !== nodes.length) {
    errors.push("Node IDs must be unique.");
  }

  for (const edge of edges) {
    if (edgeIds.has(edge.id)) {
      errors.push(`Duplicate edge ID: ${edge.id}`);
    }
    edgeIds.add(edge.id);

    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) {
      errors.push(`Edge ${edge.id} references an unknown node.`);
      continue;
    }

    connectedNodeIds.add(edge.source);
    connectedNodeIds.add(edge.target);
  }

  for (const node of nodes) {
    if (!connectedNodeIds.has(node.id)) {
      errors.push(`Node ${node.id} is orphaned.`);
    }
  }

  for (const scenario of scenarios) {
    for (const failedNodeId of scenario.failedNodeIds) {
      if (!nodeIds.has(failedNodeId)) {
        errors.push(`Scenario ${scenario.id} references unknown node ${failedNodeId}.`);
      }
    }
  }

  return errors;
}
