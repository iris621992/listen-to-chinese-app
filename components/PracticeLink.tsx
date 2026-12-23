import Link from "next/link";
import { exercisesFor, sessionHref } from "@/lib/practice/session";
import styles from "./SavedItemButton.module.css";

/** Leads from a word or character to its questions; nothing is shown when it has none. */
export default function PracticeLink({ id, locale }: { id: string; locale: string }) {
  const total = exercisesFor({ target: id })?.length;
  if (!total) return null;
  const vi = locale === "vi";
  return <Link className={styles.saveButton} href={sessionHref({ target: id }, vi)}>
    {vi ? `Bài tập (${total} câu)` : `Practice (${total})`}
  </Link>;
}
