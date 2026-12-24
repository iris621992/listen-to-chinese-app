import Link from "next/link";
import { practiceTotal } from "@/lib/practice/bank";
import { sessionHref, type LearnerContext } from "@/lib/practice/session";
import styles from "./SavedItemButton.module.css";

/** Leads from a word or character to its questions; nothing is shown when it has none or they cannot be counted. */
export default async function PracticeLink({ id, locale, context }: { id: string; locale: string; context: LearnerContext }) {
  const vi = locale === "vi";
  const total = await practiceTotal(id, vi ? "vi" : "en").catch(() => 0);
  if (!total) return null;
  return <Link className={styles.saveButton} href={sessionHref({ targets: [id] }, context)}>
    {vi ? `Bài tập (${total} câu)` : `Practice (${total})`}
  </Link>;
}
