// Build-time access to the generator's output in public/, for the statically
// exported pages. Server-only: it reads from disk.

import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import type { DataTimestamp, HistoryPoint, Package, TotalsPoint, YakVersionHistoryItem } from "./packageModel";

const publicDir = path.join(process.cwd(), "public");

// Parsed once per build worker; every package page needs the full list for
// its "more by" and "related" sections.
let packagesCache: Package[] | null = null;
let packagesById: Map<string, Package> | null = null;
let dataTimestampCache: DataTimestamp | null | undefined;

export function loadPackages(): Package[] {
  if (!packagesCache) {
    packagesCache = JSON.parse(fs.readFileSync(path.join(publicDir, "data.json"), "utf-8")) as Package[];
  }
  return packagesCache;
}

export function findPackage(id: string): Package | undefined {
  if (!packagesById) {
    packagesById = new Map(loadPackages().map((pkg) => [pkg.id, pkg]));
  }
  return packagesById.get(id);
}

function readJsonArray<T>(file: string): T[] {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf-8"));
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    // Not every package has history files yet.
    return [];
  }
}

/** Every published version of a package, as written by the generator. */
export function loadVersionHistory(id: string): YakVersionHistoryItem[] {
  return readJsonArray<YakVersionHistoryItem>(path.join(publicDir, "data", "versions", `${id}.json`));
}

/** Daily download snapshots of a package. */
export function loadDownloadHistory(id: string): HistoryPoint[] {
  return readJsonArray<HistoryPoint>(path.join(publicDir, "data", "history", `${id}.json`));
}

function parseValidDate(value: unknown): Date | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function readMetaTimestamp(dir: string): Date | undefined {
  try {
    const raw = fs.readFileSync(path.join(dir, "data", "history", "_meta.json"), "utf-8");
    const parsed = JSON.parse(raw) as { updatedAt?: unknown };
    return parseValidDate(parsed?.updatedAt);
  } catch {
    return undefined;
  }
}

function readGitDataTimestamp(dir: string): Date | undefined {
  try {
    const commitIso = execFileSync(
      "git",
      ["log", "-1", "--format=%cI", "--", "data.json", "data/history/_totals.json"],
      { cwd: dir, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] },
    ).trim();
    return parseValidDate(commitIso);
  } catch {
    return undefined;
  }
}

function resolveDataTimestamp(dir: string): DataTimestamp | undefined {
  const metaDate = readMetaTimestamp(dir);
  if (metaDate) {
    return { iso: metaDate.toISOString(), hasTime: true };
  }

  const dates = readJsonArray<TotalsPoint>(path.join(dir, "data", "history", "_totals.json"))
    .map((point) => point.date)
    .filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date));
  const latestDay = dates.length > 0 ? dates.reduce((a, b) => (b > a ? b : a)) : undefined;

  const gitDate = readGitDataTimestamp(dir);
  if (gitDate && (!latestDay || gitDate.toISOString().slice(0, 10) >= latestDay)) {
    return { iso: gitDate.toISOString(), hasTime: true };
  }

  if (!latestDay) return undefined;
  return { iso: `${latestDay}T12:00:00.000Z`, hasTime: false };
}

/**
 * When the data was last collected: the generator's exact UTC timestamp in
 * `_meta.json`, falling back to the latest git commit touching the data files,
 * and finally to the newest day in `_totals.json` (date-only). Cached once per
 * build worker so static export across ~1,500 pages runs git/disk I/O once.
 */
export function loadDataTimestamp(dir: string = publicDir): DataTimestamp | undefined {
  if (dir !== publicDir) {
    return resolveDataTimestamp(dir);
  }
  if (dataTimestampCache === undefined) {
    dataTimestampCache = resolveDataTimestamp(publicDir) ?? null;
  }
  return dataTimestampCache ?? undefined;
}
