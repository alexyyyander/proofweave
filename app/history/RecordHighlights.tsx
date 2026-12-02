import type { Locale } from "@/app/i18n/config";
import type { HistoryMilestone } from "./HistoryTimeline";
import { CardTitle, SectionTitle } from "@/app/components/ui";

const features = [
  { number: "54", en: "A proof about the zeros of the zeta function now matches Mathlib’s statement and has been replayed independently. The Dirichlet result already supports a downstream Goldbach proof.", zh: "Alpöge 与 Claude 共同发现并形式化证明。社区逐项核对了定理声明和导出证明，Dirichlet 版本随后用于三元哥德巴赫的形式证明。" },
  { number: "35", en: "Permanent tags connect the original text to a reusable Lean library. The Weil conjectures and Faltings’ theorem already draw on that foundation.", zh: "永久标签把原文与 Lean 声明连起来。Weil 猜想和 Faltings 定理的形式证明已经实际调用这套基础库。" },
  { number: "59", en: "Two teams published algebraic circuit separations. An external replay checked the Anthropic artifact. Boolean P versus NP remains open.", zh: "两个团队分别发布代数电路分离结果，Anthropic 版本已有第三方机器重放。布尔 P 与 NP 仍是开放问题。" },
];

export function RecordHighlights({ items, locale }: {items: HistoryMilestone[]; locale: Locale}) {
  const zh = locale === "zh-CN";
  const count = items.filter(item => item.impact === "landmark").length;
  return <section className="record-highlights" aria-labelledby="record-highlights-title">
    <div className="record-highlights-head"><SectionTitle id="record-highlights-title">{zh ? "本期最具影响力的进展" : "Landmarks in this update"}</SectionTitle>
      <a href="#record-landmarks">{zh ? `查看全部 ${count} 条里程碑` : `Browse all ${count} landmarks`} →</a>
    </div>
    <div className="record-features">{features.map(feature => {
      const item = items.find(record => record.number === feature.number)!;
      return <a key={item.number} href={`#history-panel-${item.number}`} className="record-feature">
        <time dateTime={item.timelineDate}>{item.timelineDate}</time>
        <CardTitle>{item.number === "54" ? (zh ? "Alpöge 与 Claude 的黎曼猜想证明" : "Alpöge and Claude’s proof of the Riemann hypothesis") : item.title}</CardTitle>
        <p>{zh ? feature.zh : feature.en}</p>
        <span className={`history-state is-${item.evidenceTone}`}>{item.evidence}</span>
        <span className="record-read">{zh ? "查看证据" : "View evidence"} →</span>
      </a>;
    })}</div>
  </section>;
}
