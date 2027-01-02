"use client";

import { useSyncExternalStore } from "react";
import { readSource } from "@/lib/signupSource";

const neverChanges = () => () => {};

export function CameFrom() {
  const source = useSyncExternalStore(neverChanges, readSource, () => "");
  return <input type="hidden" name="cameFrom" value={source} />;
}
