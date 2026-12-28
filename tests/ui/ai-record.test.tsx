import assert from "node:assert/strict";
import test from "node:test";
import { getHistoryRecord, reviewedOn } from "../../app/history/record";
import { relatedNumbers } from "../../app/history/record-relations";
import recent from "../../app/history/recent-records.json";

test("AI record preserves stable anchors and a single latest event in both languages", () => {
  const en = getHistoryRecord("en");
  const zh = getHistoryRecord("zh-CN");
  const ids = new Set(en.map(row => row.number));
  assert.equal(ids.size, en.length);
  assert.equal(en.length, 99 + recent.records.length);
  assert.equal(zh.length, en.length);
  assert.equal(en.filter(row => row.latest).length, 1);
  assert.ok(en.at(-1)?.latest && zh.at(-1)?.latest);
  assert.equal(new Date(reviewedOn).toISOString().slice(0, 10), reviewedOn);
  for (const [index, row] of en.entries()) {
    assert.ok(ids.has(String(index + 1).padStart(2, "0")));
    assert.equal(row.number, zh[index].number);
    assert.equal(row.timelineDate, zh[index].timelineDate);
    assert.equal(row.evidenceTone, zh[index].evidenceTone);
    if (index > 0) assert.ok(row.timelineDate >= en[index - 1].timelineDate);
    for (const to of relatedNumbers(row.number)) {
      assert.ok(ids.has(to), `Missing history-panel-${to}`);
      assert.ok(relatedNumbers(to).includes(row.number));
    }
  }
});

test("AI record requires bilingual copy, an evidence level and distinct HTTPS sources", () => {
  for (const row of recent.records) {
    assert.equal(new Date(row.date).toISOString().slice(0, 10), row.date);
    assert.ok(row.date <= reviewedOn);
    assert.ok(["formal", "reviewed", "reproduced", "announced", "corrected"].includes(row.tone));
    assert.ok(["landmark", "major", "specialist"].includes(row.impact));
    for (const field of [row.title, row.subject, row.scope, row.contribution, row.evidence]) {
      assert.ok(field.en.trim() && field.zh.trim(), row.number);
    }
    if (row.highlight) assert.ok(row.highlight.en.trim() && row.highlight.zh.trim());
    assert.ok(row.sources.length > 0);
    assert.equal(new Set(row.sources).size, row.sources.length);
    for (const href of row.sources) assert.equal(new URL(href).protocol, "https:");
  }
});
