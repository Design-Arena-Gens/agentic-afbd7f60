/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import type { Feature, MultiPolygon, Polygon } from "geojson";
import { useMemo, useState } from "react";

import { PolygonPreview } from "@/components/PolygonPreview";
import {
  mergePolygonsByShortestDistance,
  type PolygonFeature,
} from "@/lib/mergePolygons";

type InputFeature = Feature<Polygon | MultiPolygon>;

const DEFAULT_POLYGONS: InputFeature[] = [
  {
    type: "Feature",
    properties: { name: "Полигон A" },
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [23.312, 42.699],
          [23.314, 42.699],
          [23.314, 42.701],
          [23.312, 42.701],
          [23.312, 42.699],
        ],
      ],
    },
  },
  {
    type: "Feature",
    properties: { name: "Полигон B" },
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [23.318, 42.7],
          [23.319, 42.7],
          [23.319, 42.703],
          [23.318, 42.703],
          [23.318, 42.7],
        ],
      ],
    },
  },
  {
    type: "Feature",
    properties: { name: "Полигон C" },
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [23.323, 42.697],
          [23.325, 42.697],
          [23.325, 42.6985],
          [23.323, 42.6985],
          [23.323, 42.697],
        ],
      ],
    },
  },
];

const DEFAULT_TEXT = JSON.stringify(DEFAULT_POLYGONS, null, 2);

const normalizeInput = (data: unknown): PolygonFeature[] => {
  if (!Array.isArray(data)) {
    throw new Error("Очаква се масив от GeoJSON полигони (Feature).");
  }

  return data.map((item, index) => {
    if (!item || typeof item !== "object") {
      throw new Error(`Елемент ${index + 1} не е валиден GeoJSON Feature.`);
    }

    const feature = item as any;
    if (feature.type !== "Feature") {
      throw new Error(`Елемент ${index + 1} трябва да бъде GeoJSON Feature.`);
    }

    if (!feature.geometry) {
      throw new Error(`Липсва geometry в елемент ${index + 1}.`);
    }

    const geometry = feature.geometry;
    if (
      geometry.type !== "Polygon" &&
      geometry.type !== "MultiPolygon"
    ) {
      throw new Error(
        `Геометрията на елемент ${index + 1} трябва да бъде Polygon или MultiPolygon.`,
      );
    }

    return feature as PolygonFeature;
  });
};

export default function Home() {
  const [inputText, setInputText] = useState<string>(DEFAULT_TEXT);
  const [corridorWidth, setCorridorWidth] = useState<number>(3);

  const { polygons, parseError } = useMemo(() => {
    try {
      const parsed = JSON.parse(inputText);
      return {
        polygons: normalizeInput(parsed),
        parseError: null,
      };
    } catch (err) {
      return {
        polygons: [] as PolygonFeature[],
        parseError:
          err instanceof Error ? err.message : "Невалиден JSON формат.",
      };
    }
  }, [inputText]);

  const { merged, mergeError } = useMemo(() => {
    if (!polygons.length) {
      return {
        merged: null,
        mergeError: parseError,
      };
    }

    try {
      const result = mergePolygonsByShortestDistance(polygons, {
        corridorWidthMeters: corridorWidth,
      });

      return {
        merged: result,
        mergeError: null,
      };
    } catch (err) {
      return {
        merged: null,
        mergeError:
          err instanceof Error ? err.message : "Възникна неочаквана грешка.",
      };
    }
  }, [polygons, parseError, corridorWidth]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 py-10 text-slate-100">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6">
        <header className="flex flex-col gap-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Обединяване на разделени полигони по най-къс път
          </h1>
          <p className="max-w-3xl text-base text-slate-300">
            Инструментът намира оптималните връзки между неприпокриващи се
            полигони, изгражда минимум покриващо дърво и добавя свързващи
            коридори, за да образува единен полигон.
          </p>
        </header>

        <main className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <section className="flex flex-col gap-6 rounded-2xl bg-white/5 p-6 shadow-lg ring-1 ring-white/10">
            <div className="flex flex-col gap-2">
              <label
                className="text-sm font-medium uppercase tracking-wide text-slate-300"
                htmlFor="polygons"
              >
                GeoJSON полигони
              </label>
              <textarea
                id="polygons"
                value={inputText}
                onChange={(event) => setInputText(event.target.value)}
                spellCheck={false}
                className="h-72 w-full resize-none rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 font-mono text-xs text-slate-200 shadow-inner focus:outline-none focus:ring-2 focus:ring-emerald-400/60"
              />
              {parseError && (
                <p className="text-sm text-rose-400">{parseError}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-2 text-sm">
                <span className="font-medium uppercase tracking-wide text-slate-300">
                  Ширина на коридора (метри)
                </span>
                <input
                  type="number"
                  min={0.1}
                  step={0.1}
                  value={corridorWidth}
                  onChange={(event) => {
                    const rawValue = Number(event.target.value);
                    if (Number.isFinite(rawValue)) {
                      setCorridorWidth(Math.max(rawValue, 0.1));
                    }
                  }}
                  className="rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-slate-200 shadow-inner focus:outline-none focus:ring-2 focus:ring-emerald-400/60"
                />
              </label>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium uppercase tracking-wide text-slate-300">
                Резултат
              </span>
              <pre className="max-h-64 overflow-auto rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-xs text-emerald-200 shadow-inner">
                {mergeError
                  ? `Грешка: ${mergeError}`
                  : JSON.stringify(merged, null, 2)}
              </pre>
            </div>
          </section>

          <section className="flex min-h-[32rem] flex-col gap-4 rounded-2xl bg-white/5 p-6 shadow-lg ring-1 ring-white/10">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
              Визуализация
            </h2>
            <div className="flex-1">
              <PolygonPreview
                inputPolygons={polygons}
                mergedPolygon={merged ?? undefined}
              />
            </div>
            <p className="text-xs text-slate-400">
              Сини полигони: вход. Зелен силует: обединен резултат след добавяне
              на коридори по най-късите връзки.
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}
