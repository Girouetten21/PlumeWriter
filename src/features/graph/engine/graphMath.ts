import { CanvasViewport, Point2D, Rect2D, GraphNodeItem } from './graphEngineTypes';

/**
 * Convierte coordenadas de pantalla (clientX, clientY relativos al contenedor) a coordenadas en el espacio del lienzo.
 */
export function screenToCanvas(screenPoint: Point2D, viewport: CanvasViewport): Point2D {
  return {
    x: (screenPoint.x - viewport.x) / viewport.zoom,
    y: (screenPoint.y - viewport.y) / viewport.zoom,
  };
}

/**
 * Convierte coordenadas del espacio del lienzo a coordenadas de pantalla (relativas al contenedor).
 */
export function canvasToScreen(canvasPoint: Point2D, viewport: CanvasViewport): Point2D {
  return {
    x: canvasPoint.x * viewport.zoom + viewport.x,
    y: canvasPoint.y * viewport.zoom + viewport.y,
  };
}

/**
 * Calcula el punto de intersección en el perímetro de un rectángulo hacia el centro de otro.
 * Esto asegura que las flechas y aristas toquen el borde exacto del nodo en lugar de su centro.
 */
export function getNodeIntersectionPoint(sourceRect: Rect2D, targetRect: Rect2D): Point2D {
  const sourceCenter = {
    x: sourceRect.x + sourceRect.width / 2,
    y: sourceRect.y + sourceRect.height / 2,
  };
  const targetCenter = {
    x: targetRect.x + targetRect.width / 2,
    y: targetRect.y + targetRect.height / 2,
  };

  const dx = targetCenter.x - sourceCenter.x;
  const dy = targetCenter.y - sourceCenter.y;

  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
    return sourceCenter;
  }

  const halfWidth = sourceRect.width / 2;
  const halfHeight = sourceRect.height / 2;

  // Intersección con lados verticales vs horizontales
  const tanTheta = Math.abs(dy / dx);
  const rectRatio = halfHeight / halfWidth;

  let xOffset = 0;
  let yOffset = 0;

  if (tanTheta <= rectRatio) {
    // Interseca el lado izquierdo o derecho
    xOffset = dx > 0 ? halfWidth : -halfWidth;
    yOffset = (dx > 0 ? 1 : -1) * halfWidth * (dy / dx);
  } else {
    // Interseca el lado superior o inferior
    yOffset = dy > 0 ? halfHeight : -halfHeight;
    xOffset = (dy > 0 ? 1 : -1) * halfHeight * (dx / dy);
  }

  return {
    x: sourceCenter.x + xOffset,
    y: sourceCenter.y + yOffset,
  };
}

/**
 * Genera un SVG Path de Curva Bézier cúbica suave entre dos puntos con control de curvatura.
 */
export function getCurvedEdgePath(
  p1: Point2D,
  p2: Point2D,
  curveOffset: number = 0
): {
  path: string;
  midpoint: Point2D;
  angle: number;
} {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy);

  // Vector normal unitario perpendicular a la línea
  const nx = dist > 0 ? -dy / dist : 0;
  const ny = dist > 0 ? dx / dist : 0;

  // Puntos de control Bézier
  const curvature = Math.min(dist * 0.25, 80) + curveOffset;
  const cx1 = p1.x + dx * 0.25 + nx * curvature;
  const cy1 = p1.y + dy * 0.25 + ny * curvature;
  const cx2 = p1.x + dx * 0.75 + nx * curvature;
  const cy2 = p1.y + dy * 0.75 + ny * curvature;

  const path = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;

  // Punto medio en t = 0.5 de la curva cúbica
  // B(0.5) = (1/8)P0 + (3/8)P1 + (3/8)P2 + (1/8)P3
  const midX = 0.125 * p1.x + 0.375 * cx1 + 0.375 * cx2 + 0.125 * p2.x;
  const midY = 0.125 * p1.y + 0.375 * cy1 + 0.375 * cy2 + 0.125 * p2.y;

  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

  return {
    path,
    midpoint: { x: midX, y: midY },
    angle,
  };
}

/**
 * Calcula el encuadre óptimo (fit view) para centrar todos los nodos con margen de seguridad.
 */
export function calculateFitView(
  nodes: GraphNodeItem[],
  containerWidth: number,
  containerHeight: number,
  padding: number = 80
): CanvasViewport {
  if (nodes.length === 0 || containerWidth <= 0 || containerHeight <= 0) {
    return { x: 0, y: 0, zoom: 1 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  nodes.forEach((n) => {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + n.width);
    maxY = Math.max(maxY, n.y + n.height);
  });

  const contentWidth = Math.max(maxX - minX, 100);
  const contentHeight = Math.max(maxY - minY, 100);

  const availableWidth = Math.max(containerWidth - padding * 2, 100);
  const availableHeight = Math.max(containerHeight - padding * 2, 100);

  const zoomX = availableWidth / contentWidth;
  const zoomY = availableHeight / contentHeight;
  const zoom = Math.max(0.3, Math.min(Math.min(zoomX, zoomY), 1.2));

  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  const x = containerWidth / 2 - centerX * zoom;
  const y = containerHeight / 2 - centerY * zoom;

  return { x, y, zoom };
}
