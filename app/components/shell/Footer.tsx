import { pathForLocale } from "@/app/i18n/config";
import { reportIssueHref, reportSecurityHref } from "@/app/lib/support-contact";
import Link from "next/link";
import { BrandMark } from "../ui";
import { getI18n } from "@/app/i18n/server";

export async function Footer() {
  const { t, locale } = await getI18n();
  return (
    <footer className="site-footer site-footer-compact">
      <div className="footer-intro">
        <div className="brand footer-brand"><BrandMark /><span>Proofweave</span></div>
        <p>{t("footer.tagline")}</p>
      </div>
      <div className="footer-meta">
        <nav className="footer-legal-links" aria-label={t("footer.legalAria")}>
          <Link href={pathForLocale("/privacy", locale)}>{t("nav.item.privacy")}</Link>
          <Link href={pathForLocale("/terms", locale)}>{t("nav.item.terms")}</Link>
          <Link href={pathForLocale("/sponsor", locale)}>{t("sponsor.title")}</Link>
          <Link href={pathForLocale("/support", locale)}>{t("nav.item.support")}</Link>
          <a href={reportIssueHref} rel="noreferrer" target="_blank">{t("footer.reportIssue")} ↗</a>
          <a href={reportSecurityHref} rel="noreferrer" target="_blank">{t("footer.security")} ↗</a>
        </nav>
        <p className="footer-compact-note">{t("footer.note")}</p>
      </div>
    </footer>
  );
}
