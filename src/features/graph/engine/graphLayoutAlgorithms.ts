import { GraphNodeItem, GraphEdgeItem, Point2D } from './graphEngineTypes';

/**
 * Algoritmo de Fuerza Dirigida (Force-Directed / Spring-Electrical Simulation)
 * Crea una distribución balanceada donde los nodos conectados se atraen y los no conectados se repelen.
 */
export function applyForceLayout(
  nodes: GraphNodeItem[],
  edges: GraphEdgeItem[],
  iterations: number = 80
): Record<string, Point2D> {
  if (nodes.length === 0) return {};

  const positions: Record<string, Point2D> = {};
  const velocities: Record<string, Point2D> = {};

  // Inicializar posiciones en círculo si todos están en (0,0)
  nodes.forEach((n, idx) => {
    if (n.x === 0 && n.y === 0) {
      const angle = (idx / nodes.length) * 2 * Math.PI;
      const radius = 220 + nodes.length * 20;
      positions[n.id] = {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
      };
    } else {
      positions[n.id] = { x: n.x, y: n.y };
    }
    velocities[n.id] = { x: 0, y: 0 };
  });

  const k = Math.sqrt((800 * 800) / Math.max(nodes.length, 1)) * 1.5;
  const k2 = k * k;

  // Mapa de conexiones
  const connectedPairs = new Set<string>();
  edges.forEach((e) => {
    connectedPairs.add(`${e.sourceNodeId}__${e.targetNodeId}`);
    connectedPairs.add(`${e.targetNodeId}__${e.sourceNodeId}`);
  });

  for (let iter = 0; iter < iterations; iter++) {
    const temp = (1 - iter / iterations) * 0.15; // Enfriamiento simulado (simulated annealing)

    // 1. Repulsión electrostática entre todos los nodos
    for (let i = 0; i < nodes.length; i++) {
      const nodeA = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const nodeB = nodes[j];
        const posA = positions[nodeA.id];
        const posB = positions[nodeB.id];

        let dx = posA.x - posB.x;
        let dy = posA.y - posB.y;
        let dist = Math.hypot(dx, dy);

        if (dist < 1) {
          dx = (Math.random() - 0.5) * 2;
          dy = (Math.random() - 0.5) * 2;
          dist = Math.hypot(dx, dy);
        }

        // Fuerza de repulsión inversamente proporcional
        const repulsiveForce = (k2 / (dist * dist)) * 80;
        const fx = (dx / dist) * repulsiveForce;
        const fy = (dy / dist) * repulsiveForce;

        velocities[nodeA.id].x += fx;
        velocities[nodeA.id].y += fy;
        velocities[nodeB.id].x -= fx;
        velocities[nodeB.id].y -= fy;
      }
    }

    // 2. Atracción de resorte entre nodos conectados por relaciones
    edges.forEach((e) => {
      const posA = positions[e.sourceNodeId];
      const posB = positions[e.targetNodeId];
      if (!posA || !posB) return;

      const dx = posA.x - posB.x;
      const dy = posA.y - posB.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 1) return;

      // Fuerza de atracción tipo ley de Hooke
      const targetDist = 240;
      const attractiveForce = ((dist - targetDist) / k) * 0.8;
      const fx = (dx / dist) * attractiveForce;
      const fy = (dy / dist) * attractiveForce;

      velocities[e.sourceNodeId].x -= fx;
      velocities[e.sourceNodeId].y -= fy;
      velocities[e.targetNodeId].x += fx;
      velocities[e.targetNodeId].y += fy;
    });

    // 3. Gravedad suave hacia el centro (0,0)
    nodes.forEach((n) => {
      const pos = positions[n.id];
      const distToCenter = Math.hypot(pos.x, pos.y);
      if (distToCenter > 1) {
        velocities[n.id].x -= (pos.x / distToCenter) * 1.2;
        velocities[n.id].y -= (pos.y / distToCenter) * 1.2;
      }

      // Aplicar velocidad con amortiguación
      positions[n.id].x += velocities[n.id].x * temp;
      positions[n.id].y += velocities[n.id].y * temp;

      velocities[n.id].x *= 0.5;
      velocities[n.id].y *= 0.5;
    });
  }

  return positions;
}

/**
 * Algoritmo de Distribución Circular (Radial)
 * Agrupa los nodos por tipo de entidad en un círculo armónico.
 */
export function applyCircularLayout(nodes: GraphNodeItem[]): Record<string, Point2D> {
  const positions: Record<string, Point2D> = {};
  if (nodes.length === 0) return positions;

  // Ordenar por tipo de entidad (personajes juntos, facciones juntas, etc.)
  const sorted = [...nodes].sort((a, b) => {
    const typeA = a.entity?.type || (a.type === 'sticky' ? 'sticky' : 'other');
    const typeB = b.entity?.type || (b.type === 'sticky' ? 'sticky' : 'other');
    return typeA.localeCompare(typeB);
  });

  const radius = Math.max(260, nodes.length * 45);

  sorted.forEach((n, idx) => {
    const angle = (idx / sorted.length) * 2 * Math.PI - Math.PI / 2;
    positions[n.id] = {
      x: Math.round(Math.cos(angle) * radius),
      y: Math.round(Math.sin(angle) * radius),
    };
  });

  return positions;
}

/**
 * Algoritmo de Distribución Jerárquica (Tree Layout)
 * Organiza los nodos en niveles verticales según sus relaciones dirigidas.
 */
export function applyHierarchicalLayout(
  nodes: GraphNodeItem[],
  edges: GraphEdgeItem[]
): Record<string, Point2D> {
  const positions: Record<string, Point2D> = {};
  if (nodes.length === 0) return positions;

  // Calcular grado de entrada (cuántas aristas apuntan a este nodo)
  const inDegree: Record<string, number> = {};
  const childrenMap: Record<string, string[]> = {};

  nodes.forEach((n) => {
    inDegree[n.id] = 0;
    childrenMap[n.id] = [];
  });

  edges.forEach((e) => {
    if (inDegree[e.targetNodeId] !== undefined) {
      inDegree[e.targetNodeId]++;
    }
    if (childrenMap[e.sourceNodeId]) {
      childrenMap[e.sourceNodeId].push(e.targetNodeId);
    }
  });

  // Identificar raíces (nodos con menor grado de entrada)
  const levels: Record<string, number> = {};
  const queue: { id: string; level: number }[] = [];

  nodes.forEach((n) => {
    if (inDegree[n.id] === 0) {
      queue.push({ id: n.id, level: 0 });
      levels[n.id] = 0;
    }
  });

  if (queue.length === 0 && nodes.length > 0) {
    queue.push({ id: nodes[0].id, level: 0 });
    levels[nodes[0].id] = 0;
  }

  // BFS para asignar niveles
  while (queue.length > 0) {
    const { id, level } = queue.shift()!;
    const children = childrenMap[id] || [];
    children.forEach((childId) => {
      if (levels[childId] === undefined || levels[childId] < level + 1) {
        levels[childId] = level + 1;
        queue.push({ id: childId, level: level + 1 });
      }
    });
  }

  // Agrupar por nivel
  const nodesByLevel: Record<number, string[]> = {};
  nodes.forEach((n) => {
    const lvl = levels[n.id] ?? 0;
    if (!nodesByLevel[lvl]) nodesByLevel[lvl] = [];
    nodesByLevel[lvl].push(n.id);
  });

  const levelKeys = Object.keys(nodesByLevel)
    .map(Number)
    .sort((a, b) => a - b);

  const levelHeight = 200;
  const nodeWidthSpacing = 260;

  levelKeys.forEach((lvl) => {
    const levelNodes = nodesByLevel[lvl];
    const totalWidth = (levelNodes.length - 1) * nodeWidthSpacing;
    const startX = -totalWidth / 2;

    levelNodes.forEach((nodeId, idx) => {
      positions[nodeId] = {
        x: Math.round(startX + idx * nodeWidthSpacing),
        y: Math.round(lvl * levelHeight - (levelKeys.length * levelHeight) / 2),
      };
    });
  });

  return positions;
}

/**
 * Algoritmo de Distribución en Cuadrícula (Grid)
 */
export function applyGridLayout(nodes: GraphNodeItem[]): Record<string, Point2D> {
  const positions: Record<string, Point2D> = {};
  if (nodes.length === 0) return positions;

  const cols = Math.ceil(Math.sqrt(nodes.length * 1.4));
  const spacingX = 260;
  const spacingY = 160;

  nodes.forEach((n, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);

    const startX = -((cols - 1) * spacingX) / 2;
    const startY = -((Math.ceil(nodes.length / cols) - 1) * spacingY) / 2;

    positions[n.id] = {
      x: Math.round(startX + col * spacingX),
      y: Math.round(startY + row * spacingY),
    };
  });

  return positions;
}
