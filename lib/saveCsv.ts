/** Hands a finished CSV text to the browser as a file. */
export function saveCsv(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name.replace(/[\\/:*?"<>|]+/g, " ").trim() || "yunchinese"}.csv`;
  link.click();
  // The browser still reads the address right after the click.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
