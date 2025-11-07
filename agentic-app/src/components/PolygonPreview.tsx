import type { Feature, MultiPolygon, Polygon, Position } from "geojson";
import clsx from "clsx";
import { memo, useMemo } from "react";

type PolygonLike = Feature<Polygon | MultiPolygon>;

interface PolygonPreviewProps {
  inputPolygons: PolygonLike[];
  mergedPolygon?: PolygonLike | null;
}

interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

const collectCoords = (geometry: Polygon | MultiPolygon): Position[] => {
  const coords: Position[] = [];

  if (geometry.type === "Polygon") {
    geometry.coordinates.forEach((ring) => {
      coords.push(...ring);
    });
  } else {
    geometry.coordinates.forEach((poly) => {
      poly.forEach((ring) => {
        coords.push(...ring);
      });
    });
  }

  return coords;
};

const computeBounds = (polygons: PolygonLike[]): Bounds | null => {
  if (polygons.length === 0) {
    return null;
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  polygons.forEach((poly) => {
    const coords = collectCoords(poly.geometry);

    coords.forEach(([x, y]) => {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    });
  });

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) {
    return null;
  }

  const padding = 0.05;
  const width = Math.max(maxX - minX, 1);
  const height = Math.max(maxY - minY, 1);

  const padX = width * padding;
  const padY = height * padding;

  return {
    minX: minX - padX,
    maxX: maxX + padX,
    minY: minY - padY,
    maxY: maxY + padY,
  };
};

const projectPoint = ([x, y]: Position, bounds: Bounds) => {
  const width = bounds.maxX - bounds.minX || 1;
  const height = bounds.maxY - bounds.minY || 1;

  const px = ((x - bounds.minX) / width) * 100;
  const py = 100 - ((y - bounds.minY) / height) * 100;

  return `${px},${py}`;
};

const polygonToPath = (polygon: PolygonLike, bounds: Bounds) => {
  const { geometry } = polygon;
  const segments: string[] = [];

  if (geometry.type === "Polygon") {
    geometry.coordinates.forEach((ring) => {
      if (ring.length === 0) {
        return;
      }

      const [first, ...rest] = ring;
      segments.push(
        `M ${projectPoint(first, bounds)} ${rest
          .map((coord) => `L ${projectPoint(coord, bounds)}`)
          .join(" ")} Z`,
      );
    });
  } else {
    geometry.coordinates.forEach((poly) => {
      poly.forEach((ring) => {
        if (ring.length === 0) {
          return;
        }

        const [first, ...rest] = ring;
        segments.push(
          `M ${projectPoint(first, bounds)} ${rest
            .map((coord) => `L ${projectPoint(coord, bounds)}`)
            .join(" ")} Z`,
        );
      });
    });
  }

  return segments.join(" ");
};

const PolygonPreviewComponent: React.FC<PolygonPreviewProps> = ({
  inputPolygons,
  mergedPolygon,
}) => {
  const polygonsToDisplay = useMemo(() => {
    const list: PolygonLike[] = [...inputPolygons];

    if (mergedPolygon) {
      list.push(mergedPolygon);
    }

    return list;
  }, [inputPolygons, mergedPolygon]);

  const bounds = useMemo(
    () => computeBounds(polygonsToDisplay),
    [polygonsToDisplay],
  );

  if (!bounds) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-zinc-500">
        Няма достатъчно данни за визуализация.
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 100 100"
      className="h-full w-full rounded-lg border border-zinc-200 bg-white shadow-sm"
      preserveAspectRatio="xMidYMid meet"
    >
      {inputPolygons.map((poly, index) => (
        <path
          key={`input-${index}`}
          d={polygonToPath(poly, bounds)}
          className={clsx(
            "fill-sky-200/50 stroke-sky-500",
            "stroke-[0.4] transition-all",
          )}
        />
      ))}
      {mergedPolygon && (
        <path
          d={polygonToPath(mergedPolygon, bounds)}
          className="fill-emerald-300/30 stroke-emerald-600 stroke-[0.6]"
        />
      )}
    </svg>
  );
};

export const PolygonPreview = memo(PolygonPreviewComponent);
