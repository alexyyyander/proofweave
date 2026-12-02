import type { Locale } from "@/app/i18n/config";
import type { EvidenceTone, HistoryMilestone } from "./HistoryTimeline";
import { milestones } from "./milestones";
import { localizeMilestones, zhMilestoneCopy } from "./milestone-copy";
import additions from "./autumn-records.json";

import type { Impact } from "./record-relations";

// The original numbers remain permanent even when a later record revises the evidence.
const historicalImpact: Record<string, Impact> = {
  "01": "major", "02": "specialist", "03": "specialist", "04": "major", "05": "major",
  "06": "major", "07": "major", "08": "major", "09": "major", "10": "major",
  "11": "major", "12": "major", "13": "specialist", "14": "specialist", "15": "major",
  "16": "major", "17": "major", "18": "major", "19": "major", "20": "major",
  "21": "major", "22": "specialist", "23": "landmark", "24": "landmark", "25": "landmark",
};

function sourceLabel(href: string) {
  const url = new URL(href);
  if (url.hostname === "github.com") return url.pathname.split("/").slice(1, 3).join("/") +
    (url.pathname.includes("/blob/") ? " · " + url.pathname.split("/").at(-1) : "");
  if (url.hostname === "arxiv.org") return "arXiv " + url.pathname.split("/").at(-1);
  return url.hostname.replace(/^www\./, "") + (url.hostname === "hexagonmath.org" ? " · " + url.pathname.split("/").at(-1) : "");
}

export function getHistoryRecord(locale: Locale): HistoryMilestone[] {
  const lang = locale === "zh-CN" ? "zh" : "en";
  const original = lang === "zh" ? localizeMilestones(milestones, zhMilestoneCopy) : milestones;
  const newRecords: HistoryMilestone[] = additions.map((row, index) => ({
    number: row.number, date: row.date, timelineDate: row.date, title: row.title[lang],
    shortTitle: row.title[lang], system: row.subject[lang], summary: row.scope[lang],
    contribution: row.contribution[lang], evidence: row.evidence[lang], evidenceTone: row.tone as EvidenceTone,
    impact: row.impact as Impact, timelineLane: index % 2 ? "above" : "below",
    sources: row.sources.map(href => ({ href, label: sourceLabel(href) })),
    latest: index === additions.length - 1,
  }));
  return [...original.map(item => ({ ...item, latest: false, impact: historicalImpact[item.number] })), ...newRecords];
}
