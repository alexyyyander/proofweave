import type { HistoryMilestone } from "./HistoryTimeline";

// Early records use a midpoint for chart layout. Publish only the known precision.
export function recordDate(item: HistoryMilestone): string {
  return item.datePrecision === "month" ? item.timelineDate.slice(0, 7) : item.timelineDate;
}
