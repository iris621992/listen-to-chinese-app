"use server";

import { redirect } from "next/navigation";
import { accountHref, type AccountLocale } from "@/lib/auth/accountLocale";
import { getLearnerIdentity } from "@/lib/auth/learnerIdentity";
import { createServerAuthClient } from "@/lib/supabase/authServer";

const AVATARS = "learner-avatars";

/** Permanently deletes the signed-in learner's account after they type their password again. */
export async function deleteLearnerAccount(formData: FormData) {
  const locale: AccountLocale = formData.get("uiLang") === "vi" ? "vi" : "en";
  const fail = (reason: string): never => {
    const href = accountHref("/account/settings", locale);
    redirect(`${href}${href.includes("?") ? "&" : "?"}delete_error=${reason}#delete-account`);
  };
  const password = formData.get("password");
  const identity = await getLearnerIdentity();
  if (!identity?.email) redirect(accountHref("/login", locale));
  if (formData.get("confirm") !== "yes" || typeof password !== "string" || !password || password.length > 128) fail("password");

  const client = await createServerAuthClient();
  const { data: signedIn, error: passwordError } = await client.auth.signInWithPassword({
    email: identity.email, password: password as string,
  });
  if (passwordError || signedIn.user?.id !== identity.userId) fail("password");

  // The database checks again: own account only, password typed within five minutes, no staff account.
  const { data: check, error: checkError } = await client.rpc("delete_my_learner_account_v1", { p_check_only: true });
  if (check === "STAFF_ACCOUNT") fail("staff");
  if (checkError || check !== "ALLOWED") fail("failed");

  // Profile pictures live outside the database, so they are removed first.
  const bucket = client.storage.from(AVATARS);
  const { data: files, error: listError } = await bucket.list(identity.userId, { limit: 1000 });
  if (listError) fail("failed");
  if (files?.length) {
    const { error } = await bucket.remove(files.map((file) => `${identity.userId}/${file.name}`));
    if (error) fail("failed");
  }

  const { data: result, error } = await client.rpc("delete_my_learner_account_v1", { p_check_only: false });
  if (error || result !== "DELETED") fail("failed");
  await client.auth.signOut({ scope: "local" });
  const login = accountHref("/login", locale);
  redirect(`${login}${login.includes("?") ? "&" : "?"}account_deleted=1`);
}
