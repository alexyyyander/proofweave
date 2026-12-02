"use client";

import { useId, useState } from "react";
import { Button, CardTitle, Select } from "@/app/components/ui";
import type { Locale } from "@/app/i18n/config";
import { recordDate } from "./record-date";
import type { HistoryMilestone } from "./HistoryTimeline";

type Props = {
  records: HistoryMilestone[];
  active: HistoryMilestone;
  locale: Locale;
  onSelect: (number: string) => void;
};

export function RecordOverview({ records, active, locale, onSelect }: Props) {
  const zh = locale === "zh-CN";
  const year = active.timelineDate.slice(0, 4);
  const monthIndex = Number(active.timelineDate.slice(5, 7)) - 1;
  const months = Array.from({ length: 12 }, () => [] as HistoryMilestone[]);
  for (const entry of records) {
    if (entry.timelineDate.startsWith(year + "-")) months[Number(entry.timelineDate.slice(5, 7)) - 1].push(entry);
  }
  const maxCount = Math.max(...months.map(month => month.length), 1);
  const monthFormatter = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const rank = { landmark: 0, major: 1, specialist: 2 };
  const dates = new Map<string, HistoryMilestone[]>();
  for (const entry of months[monthIndex]) {
    const date = recordDate(entry);
    const day = dates.get(date);
    if (day) day.push(entry);
    else dates.set(date, [entry]);
  }
  for (const day of dates.values()) day.sort((a, b) => rank[a.impact ?? "specialist"] - rank[b.impact ?? "specialist"]);
  const ordered = dates.get(recordDate(active))!;
  const [expandedDate, setExpandedDate] = useState("");
  const limit = 4;
  const expanded = expandedDate === active.timelineDate;
  const visible = expanded ? ordered : ordered.slice(0, limit);
  if (!visible.includes(active)) visible[limit - 1] = active;
  const listId = useId();

  return <div className="record-overview">
    <div className="record-chart-head">
      <CardTitle>{zh ? "每月记录数" : "Records by month"}</CardTitle><span>{year}</span>
    </div>
    <div className="record-months" role="group" aria-label={zh ? "选择月份" : "Choose a month"}>
      {months.map((month, index) => {
        const name = monthFormatter.format(Date.UTC(Number(year), index, 1));
        const count = month.length;
        return <Button type="button" key={index} disabled={!count} aria-pressed={index === monthIndex}
          aria-label={zh ? `${name}，${count} 条记录` : `${name}, ${count} records`}
          onClick={() => { if (index !== monthIndex && count) onSelect(month[count - 1].number); }}>
          <span className="record-month-count">{count}</span>
          <span className="record-bar-track" aria-hidden="true"><i style={{ height: `${100 * count / maxCount}%` }} /></span>
          <span className="record-month-label">{name}</span>
        </Button>;
      })}
    </div>
    <div className="record-agenda">
      <label className="record-day-picker">{zh ? "选择日期" : "Choose a date"}
        <Select value={recordDate(active)} onChange={event => onSelect(dates.get(event.target.value)![0].number)}>
          {Array.from(dates).reverse().map(([date, group]) => <option value={date} key={date}>
            {date} · {zh ? `${group.length} 条` : `${group.length} ${group.length === 1 ? "record" : "records"}`}
          </option>)}
        </Select>
      </label>
      <div className="record-day-entries">
        <ul id={listId}>{visible.map(entry => <li key={entry.number}>
          <a href={`#history-panel-${entry.number}`} aria-current={active.number === entry.number ? "true" : undefined}>
            <span>{entry.title}</span><span aria-hidden="true">→</span>
          </a>
        </li>)}</ul>
        {ordered.length > limit && <Button type="button" className="record-show-more" aria-expanded={expanded} aria-controls={listId}
          onClick={() => setExpandedDate(expanded ? "" : active.timelineDate)}>
          {expanded ? (zh ? "收起" : "Show fewer") : (zh ? `展开其余 ${ordered.length - limit} 条` : `Show ${ordered.length - limit} more`)}
        </Button>}
      </div>
    </div>
  </div>;
}
