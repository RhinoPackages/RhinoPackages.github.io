"use client";

import { useEffect, useState } from "react";
import { formatDate, formatDateTime, formatLocalDateTime } from "./format";
import type { DataTimestamp } from "./packageModel";

/**
 * When the data was collected. Static HTML shows US Eastern time so builds are
 * deterministic; once hydrated, an exact timestamp swaps to the visitor's zone.
 */
export function DataUpdated({ iso, hasTime }: DataTimestamp) {
  const [local, setLocal] = useState<string>();
  useEffect(() => {
    if (hasTime) setLocal(formatLocalDateTime(iso));
  }, [iso, hasTime]);

  return <time dateTime={iso}>{local ?? (hasTime ? formatDateTime(iso) : formatDate(iso))}</time>;
}
