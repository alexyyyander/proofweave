import { PageTitle, Select, Input, Textarea, Button } from "@/app/components/ui/primitives";
import Link from "next/link";
import { SiteFrame } from "@/app/components/shell/SiteFrame";
import { frontierDisplayTitle } from "@/app/components/research/FrontierHomeCard";
import { pathForLocale } from "@/app/i18n/config";
import { getI18n } from "@/app/i18n/server";
import { getCatalogRepository } from "@/db/repositories/catalog";
import { reportIssueHref } from "@/app/lib/support-contact";
import styles from "./sponsor.module.css";

// Bound both fields of the GitHub GET form. Even percent-encoded Unicode
// stays below 4 KiB (300 UTF-16 units of body and 100 code points of title).
const titleLimit = 100;
const offerLimit = 300;

function draftTitle(title: string) {
  const characters = Array.from(title);
  return characters.length > titleLimit
    ? characters.slice(0, titleLimit - 1).join("") + "…"
    : title;
}

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t("sponsor.title") };
}

export default async function SponsorPage() {
  const { t, locale } = await getI18n();
  const projects = await getCatalogRepository().list("frontier", 3).catch(() => null);
  return <SiteFrame active="explore" className="site-shell public-shell">
    <section className={styles.page}>
      <Link href={pathForLocale("/", locale) + "#public-frontier"}>← {t("sponsor.back")}</Link>
      <PageTitle>{t("sponsor.title")}</PageTitle>
      <p>{t("sponsor.blurb")}</p>
      <form method="get" action={reportIssueHref} target="_blank" rel="noopener noreferrer">
        <label htmlFor="sponsor-target">{t("sponsor.select")}</label>
        {projects?.length ? <Select id="sponsor-target" name="title" defaultValue="" required>
          <option value="" disabled>{t("sponsor.placeholder")}</option>
          {projects.map(project => {
            const title = frontierDisplayTitle(project, t);
            return <option key={project.id} value={draftTitle(`${t("sponsor.subject")} · ${title} (${project.slug})`)}>{title}</option>;
          })}
        </Select> : <>
          <p id="sponsor-catalog-state">{t(projects ? "sponsor.empty" : "sponsor.unavailable")}</p>
          <Input id="sponsor-target" name="title" maxLength={titleLimit} required aria-describedby="sponsor-catalog-state" />
        </>}
        <label htmlFor="sponsor-offer">{t("sponsor.offer")}</label>
        <p id="sponsor-offer-hint">{t("sponsor.offerHint", { count: offerLimit })}</p>
        <Textarea id="sponsor-offer" aria-describedby="sponsor-offer-hint" name="body" rows={5} maxLength={offerLimit} required placeholder={t("sponsor.template")} />
        <p>{t("sponsor.public")}</p>
        <Button type="submit">{t("sponsor.draft")} <span aria-hidden="true">↗</span></Button>
      </form>
    </section>
  </SiteFrame>;
}
