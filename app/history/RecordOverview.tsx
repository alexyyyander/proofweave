"use client";

import { useId, useState } from "react";
import { Button, CardTitle } from "@/app/components/ui";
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
  const years = [...new Set(records.map(record => record.timelineDate.slice(0, 4)))];
  const monthIndex = Number(active.timelineDate.slice(5, 7)) - 1;
  const months = Array.from({ length: 12 }, () => [] as HistoryMilestone[]);
  for (const entry of records) {
    if (entry.timelineDate.startsWith(year + "-")) months[Number(entry.timelineDate.slice(5, 7)) - 1].push(entry);
  }
  const maxCount = Math.max(...months.map(month => month.length), 1);
  const monthFormatter = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const rank = { landmark: 0, major: 1, specialist: 2 };
  for (const month of months) month.sort((a, b) =>
    rank[a.impact ?? "specialist"] - rank[b.impact ?? "specialist"] ||
    b.timelineDate.localeCompare(a.timelineDate) || Number(a.number) - Number(b.number));
  const ordered = months[monthIndex];
  const [page, setPage] = useState({ month: monthIndex, limit: 4 });
  const limit = page.month === monthIndex ? page.limit : 4;
  const listId = useId();
  const monthName = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" })
    .format(Date.UTC(Number(year), monthIndex, 1));

  return <div className="record-overview">
    <div className="record-chart-head">
      <CardTitle>{zh ? "每月记录数" : "Records by month"}</CardTitle>
      {years.length === 1 ? <span>{year}</span> : (
        <div className="record-filters" role="group" aria-label={zh ? "选择年份" : "Choose a year"}>
          {years.map(option => <Button key={option} type="button" aria-pressed={year === option}
            onClick={() => {
              const last = records.filter(record => record.timelineDate.startsWith(option + "-")).at(-1);
              if (last && year !== option) onSelect(last.number);
            }}>{option}</Button>)}
        </div>
      )}
    </div>
    <div className="record-months" role="group" aria-label={zh ? "选择月份" : "Choose a month"}>
      {months.map((month, index) => {
        const name = monthFormatter.format(Date.UTC(Number(year), index, 1));
        const count = month.length;
        return <Button type="button" key={index} disabled={!count} aria-pressed={index === monthIndex}
          aria-label={zh ? `${name}，${count} 条记录` : `${name}, ${count} records`}
          onClick={() => { if (index !== monthIndex && count) {
            setPage({ month: index, limit: 4 });
            onSelect(month[0].number);
          } }}>
          <span className="record-month-count">{count}</span>
          <span className="record-bar-track" aria-hidden="true"><i style={{ height: `${100 * count / maxCount}%` }} /></span>
          <span className="record-month-label">{name}</span>
        </Button>;
      })}
    </div>
    <div className="record-agenda">
      <div className="record-month-heading">
        <CardTitle>{zh ? `${monthName}的记录` : `${monthName} records`}</CardTitle>
        <span>{zh ? "按影响力排序" : "By editorial impact"}</span>
      </div>
      <div className="record-month-entries">
        <ul id={listId}>{ordered.slice(0, limit).map(entry => <li key={entry.number}>
          <a href={`#history-panel-${entry.number}`} aria-current={active.number === entry.number ? "true" : undefined}>
            <time dateTime={recordDate(entry)}>{recordDate(entry)}</time>
            <span>{entry.title}</span><span aria-hidden="true">→</span>
          </a>
        </li>)}</ul>
        {ordered.length > 4 && <Button type="button" className="record-show-more" aria-controls={listId}
          onClick={() => setPage({ month: monthIndex, limit: limit < ordered.length ? limit + 8 : 4 })}>
          {limit < ordered.length
            ? (zh ? `查看更多（${Math.min(8, ordered.length - limit)} 条）` : `Show ${Math.min(8, ordered.length - limit)} more`)
            : (zh ? "收起" : "Show fewer")}
        </Button>}
      </div>
    </div>
  </div>;
}
