import type { Locale } from "@/app/i18n/config";
import type { HistoryMilestone } from "./HistoryTimeline";
import { CardTitle, SectionTitle } from "@/app/components/ui";

export function RecordHighlights({ items, locale }: {items: HistoryMilestone[]; locale: Locale}) {
  const zh = locale === "zh-CN";
  const features = items.filter(item => item.highlight).slice(-3).reverse();
  const count = items.filter(item => item.impact === "landmark").length;
  return <section className="record-highlights" aria-labelledby="record-highlights-title">
    <div className="record-highlights-head"><SectionTitle id="record-highlights-title">{zh ? "近期重点进展" : "Recent highlights"}</SectionTitle>
      <a href="#record-landmarks">{zh ? `查看全部 ${count} 条里程碑` : `Browse all ${count} landmarks`} →</a>
    </div>
    <div className="record-features">{features.map(item => (
      <a key={item.number} href={`#history-panel-${item.number}`} className="record-feature">
        <time dateTime={item.timelineDate}>{item.timelineDate}</time>
        <CardTitle>{item.title}</CardTitle>
        <p>{item.highlight}</p>
        <span className={`history-state is-${item.evidenceTone}`}>{item.evidence}</span>
        <span className="record-read">{zh ? "查看证据" : "View evidence"} →</span>
      </a>
    ))}</div>
  </section>;
}
