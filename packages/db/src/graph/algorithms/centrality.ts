/**
 * Centrality Algorithms
 * Measure node importance in the investigation graph
 */

import betweennessLib from "graphology-metrics/centrality/betweenness.js";
import pagerankLib from "graphology-metrics/centrality/pagerank.js";
import degreeLib from "graphology-metrics/centrality/degree.js";
import closenessLib from "graphology-metrics/centrality/closeness.js";
import { getGraph } from "../connection.js";

// Handle ESM default exports
const betweennessCentrality = (betweennessLib as any).default || betweennessLib;
const pagerank = (pagerankLib as any).default || pagerankLib;
const degreeCentrality = (degreeLib as any).default || degreeLib;
const closenessCentrality = (closenessLib as any).default || closenessLib;
import { parseNodeKey, type NodeType } from "../models/index.js";

export interface CentralityScore {
  nodeKey: string;
  nodeType: NodeType;
  id: string;
  name: string;
  score: number;
}

export interface CentralityResult {
  scores: Map<string, number>;
  ranked: CentralityScore[];
  min: number;
  max: number;
  mean: number;
}

/**
 * Calculate betweenness centrality for the entire graph
 */
export function betweenness(): CentralityResult {
  const graph = getGraph();

  if (graph.order === 0) {
    return emptyResult();
  }

  const scores = betweennessCentrality(graph);
  return buildCentralityResult(scores);
}

/**
 * Calculate betweenness centrality for a specific node
 */
export function nodeBetweenness(nodeKey: string): number {
  const graph = getGraph();

  if (!graph.hasNode(nodeKey)) {
    return 0;
  }

  const scores = betweennessCentrality(graph);
  return scores[nodeKey] ?? 0;
}

/**
 * Calculate PageRank for the entire graph
 */
export function pagerankScores(
  options: {
    alpha?: number;
    maxIterations?: number;
    tolerance?: number;
  } = {},
): CentralityResult {
  const graph = getGraph();

  if (graph.order === 0) {
    return emptyResult();
  }

  const scores = pagerank(graph, {
    alpha: options.alpha ?? 0.85,
    maxIterations: options.maxIterations ?? 100,
    tolerance: options.tolerance ?? 1e-6,
  });

  return buildCentralityResult(scores);
}

/**
 * Calculate degree centrality for the entire graph
 */
export function degree(): CentralityResult {
  const graph = getGraph();

  if (graph.order === 0) {
    return emptyResult();
  }

  const scores = degreeCentrality(graph);
  return buildCentralityResult(scores);
}

/**
 * Calculate in-degree centrality (for directed graphs)
 */
export function inDegree(): CentralityResult {
  const graph = getGraph();

  if (graph.order === 0) {
    return emptyResult();
  }

  const scores = degreeCentrality.inDegreeCentrality(graph);
  return buildCentralityResult(scores);
}

/**
 * Calculate out-degree centrality (for directed graphs)
 */
export function outDegree(): CentralityResult {
  const graph = getGraph();

  if (graph.order === 0) {
    return emptyResult();
  }

  const scores = degreeCentrality.outDegreeCentrality(graph);
  return buildCentralityResult(scores);
}

/**
 * Calculate closeness centrality for the entire graph
 */
export function closeness(): CentralityResult {
  const graph = getGraph();

  if (graph.order === 0) {
    return emptyResult();
  }

  const scores = closenessCentrality(graph);
  return buildCentralityResult(scores);
}

/**
 * Get the most central nodes by a specific metric
 */
export function mostCentral(
  metric: "betweenness" | "pagerank" | "degree" | "closeness" = "betweenness",
  limit: number = 10,
): CentralityScore[] {
  let result: CentralityResult;

  switch (metric) {
    case "pagerank":
      result = pagerankScores();
      break;
    case "degree":
      result = degree();
      break;
    case "closeness":
      result = closeness();
      break;
    case "betweenness":
    default:
      result = betweenness();
      break;
  }

  return result.ranked.slice(0, limit);
}

/**
 * Get centrality scores for a specific node type
 */
export function centralityByNodeType(
  metric: "betweenness" | "pagerank" | "degree" | "closeness",
  nodeType: NodeType,
): CentralityScore[] {
  const result = mostCentral(metric, Infinity);
  return result.filter((score) => score.nodeType === nodeType);
}

/**
 * Calculate composite centrality score using multiple metrics
 */
export function compositeCentrality(
  weights: {
    betweenness?: number;
    pagerank?: number;
    degree?: number;
    closeness?: number;
  } = {},
): CentralityResult {
  const graph = getGraph();

  if (graph.order === 0) {
    return emptyResult();
  }

  const w = {
    betweenness: weights.betweenness ?? 0.25,
    pagerank: weights.pagerank ?? 0.25,
    degree: weights.degree ?? 0.25,
    closeness: weights.closeness ?? 0.25,
  };

  const total = w.betweenness + w.pagerank + w.degree + w.closeness;
  w.betweenness /= total;
  w.pagerank /= total;
  w.degree /= total;
  w.closeness /= total;

  const betweennessScores = betweenness().scores;
  const pagerankResult = pagerankScores().scores;
  const degreeScores = degree().scores;
  const closenessScores = closeness().scores;

  const compositeScores: Record<string, number> = {};

  graph.forEachNode((nodeKey) => {
    const bScore = normalize(
      betweennessScores.get(nodeKey) ?? 0,
      betweennessScores,
    );
    const pScore = normalize(pagerankResult.get(nodeKey) ?? 0, pagerankResult);
    const dScore = normalize(degreeScores.get(nodeKey) ?? 0, degreeScores);
    const cScore = normalize(
      closenessScores.get(nodeKey) ?? 0,
      closenessScores,
    );

    compositeScores[nodeKey] =
      w.betweenness * bScore +
      w.pagerank * pScore +
      w.degree * dScore +
      w.closeness * cScore;
  });

  return buildCentralityResult(compositeScores);
}

/**
 * Find bridge nodes that connect different parts of the graph
 */
export function bridgeNodes(threshold: number = 0.5): CentralityScore[] {
  const result = betweenness();

  if (result.max === 0) {
    return [];
  }

  const normalizedThreshold = threshold * result.max;
  return result.ranked.filter((score) => score.score >= normalizedThreshold);
}

/**
 * Build CentralityResult from raw scores
 */
function buildCentralityResult(
  scores: Record<string, number>,
): CentralityResult {
  const graph = getGraph();
  const scoreMap = new Map<string, number>();
  const ranked: CentralityScore[] = [];

  let min = Infinity;
  let max = -Infinity;
  let sum = 0;

  for (const [nodeKey, score] of Object.entries(scores)) {
    scoreMap.set(nodeKey, score);
    min = Math.min(min, score);
    max = Math.max(max, score);
    sum += score;

    const attrs = graph.getNodeAttributes(nodeKey);
    const { nodeType, id } = parseNodeKey(nodeKey);

    ranked.push({
      nodeKey,
      nodeType,
      id,
      name: (attrs as { name?: string }).name ?? id,
      score,
    });
  }

  ranked.sort((a, b) => b.score - a.score);

  const count = Object.keys(scores).length;
  const mean = count > 0 ? sum / count : 0;

  return {
    scores: scoreMap,
    ranked,
    min: count > 0 ? min : 0,
    max: count > 0 ? max : 0,
    mean,
  };
}

/**
 * Return empty result for empty graphs
 */
function emptyResult(): CentralityResult {
  return {
    scores: new Map(),
    ranked: [],
    min: 0,
    max: 0,
    mean: 0,
  };
}

/**
 * Normalize a score to 0-1 range
 */
function normalize(value: number, scores: Map<string, number>): number {
  const values = Array.from(scores.values());
  const min = Math.min(...values);
  const max = Math.max(...values);

  if (max === min) {
    return 0;
  }

  return (value - min) / (max - min);
}
