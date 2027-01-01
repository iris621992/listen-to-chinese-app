import { cache } from "react";

/** One note per page being made, so that a page with missing parts is never kept for other readers. */
const notes = cache(() => ({ failed: false }));
export const noteFailedRead = () => { notes().failed = true; };
export const aReadFailed = () => notes().failed;
