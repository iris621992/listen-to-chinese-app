import Link from "next/link";
import { EXERCISES } from "@/lib/practice/exercises";
import { exercisesFor, sessionHref, type LearnerContext } from "@/lib/practice/session";
import styles from "./SavedItemButton.module.css";

/** Leads from a word or character to its questions; nothing is shown when it has none. */
export default function PracticeLink({ id, locale, context }: { id: string; locale: string; context: LearnerContext }) {
  const total = exercisesFor({ targets: [id] }, EXERCISES)?.length;
  if (!total) return null;
  const vi = locale === "vi";
  return <Link className={styles.saveButton} href={sessionHref({ targets: [id] }, context)}>
    {vi ? `Bài tập (${total} câu)` : `Practice (${total})`}
  </Link>;
}
