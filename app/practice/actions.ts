"use server";

import type { AccountLocale } from "@/lib/auth/accountLocale";
import * as bank from "@/lib/practice/bank";
import type { CountedTarget, PracticeCount, PracticeFamily } from "@/lib/practice/session";

// The browser asks the site, not the database, so the question bank stays open to this site only.

export async function findTargets(query: string, families: readonly PracticeFamily[], locale: AccountLocale): Promise<CountedTarget[]> {
  return bank.findTargets(query, families, locale);
}

export async function countQuestions(targets: readonly string[], group: string | null, locale: AccountLocale): Promise<PracticeCount[]> {
  return bank.countQuestions(targets, group, locale);
}
