/**
 * How the web server reads published lessons. The database gives them to this site only: the server proves who it is with
 * LEARNER_SITE_KEY, which must never get a NEXT_PUBLIC_ name. Without the key the request is an ordinary visitor's request.
 */
export const contentKeyHeaders = (): Record<string, string> => {
  const key = process.env.LEARNER_SITE_KEY?.trim();
  return key ? { "x-learner-site-key": key } : {};
};

/**
 * The only reads that may be kept and shown to everyone. Each returns the same published content to every reader.
 * Never add anything that depends on who is asking, such as saved items, notes, answers or accounts.
 */
export const SHARED_READS: ReadonlySet<string> = new Set([
  "hanzi_character_current_publications_v2",
  "grammar_current_publications_v1",
  "rpc/get_public_vocabulary_entries",
  ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map((version) => `rpc/get_public_vocabulary_entry_v${version}`),
]);

const REST = "/rest/v1/";
const VERSION_READ = `${REST}rpc/published_content_version_v1`;
export const VERSION_MS = 1_000;
const MISSING_MS = 5 * 60_000;
const VERSION_TIMEOUT_MS = 2_500;
/** A new publication changes the version and with it every key, so this only limits how long unused copies are kept. */
const KEEP_SECONDS = 60 * 60;

type Stored = { status: number; body: string; headers: [string, string][] };
type Keep = (key: string[], load: () => Promise<Stored>) => Promise<Stored>;

const keepWithNext: Keep = async (key, load) => {
  const { unstable_cache } = await import("next/cache");
  return unstable_cache(load, key, { revalidate: KEEP_SECONDS })();
};

const store = async (response: Response): Promise<Stored> => ({
  status: response.status,
  body: await response.text(),
  headers: ["content-type", "content-range"].flatMap((name) => {
    const value = response.headers.get(name);
    return value ? [[name, value] as [string, string]] : [];
  }),
});
const restore = ({ status, body, headers }: Stored) => new Response(body, { status, headers });

/** A fetch that keeps shared reads until something new is published. Failures are never kept. */
export function createSharedFetch(publishableKey: string, { request = fetch, keep = keepWithNext, now = Date.now }: {
  request?: typeof fetch; keep?: Keep; now?: () => number;
} = {}): typeof fetch {
  let version: { value: string | null; until: number } = { value: null, until: 0 };
  let checking: Promise<string | null> | null = null;
  /** Functions this database does not have yet, so that asking again does not cost a round trip on every page. */
  const missing = new Map<string, { answer: Stored; until: number }>();

  /** Reads on their way, so that the same question is not sent twice at the same time. */
  const asking = new Map<string, Promise<Stored>>();

  async function readOnce(key: string[], load: () => Promise<Response>): Promise<Stored> {
    let failed: Response | null = null;
    try {
      return await keep(key, async () => {
        const response = await load();
        if (response.ok) return store(response);
        failed = response;
        throw new Error("The published content could not be read.");
      });
    } catch (error) {
      if (failed) return store(failed);
      throw error;
    }
  }

  async function readVersion(origin: string): Promise<string | null> {
    try {
      const response = await request(`${origin}${VERSION_READ}`, {
        method: "POST", body: "{}", cache: "no-store", signal: AbortSignal.timeout(VERSION_TIMEOUT_MS),
        headers: { apikey: publishableKey, "content-type": "application/json", ...contentKeyHeaders() },
      });
      if (response.ok) {
        const value: unknown = await response.json();
        version = { value: typeof value === "string" && value ? value : null, until: now() + VERSION_MS };
      } else if (response.status === 404) {
        version = { value: null, until: now() + MISSING_MS };
      } else {
        // While the database cannot answer, the last known copies keep the lessons open.
        version = { value: version.value, until: now() + VERSION_MS };
      }
    } catch {
      version = { value: version.value, until: now() + VERSION_MS };
    }
    return version.value;
  }
  const currentVersion = async (origin: string) => {
    if (now() < version.until) return version.value;
    checking ??= readVersion(origin).finally(() => { checking = null; });
    return checking;
  };

  return async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const headers = new Headers(init?.headers);
    const name = url.pathname.startsWith(REST) ? url.pathname.slice(REST.length) : "";
    const method = init?.method ?? "GET";
    const signedIn = (headers.get("authorization") ?? `Bearer ${publishableKey}`) !== `Bearer ${publishableKey}`;
    const reads = name.startsWith("rpc/") ? method === "POST" : method === "GET";
    if (input instanceof Request || !SHARED_READS.has(name) || signedIn || !reads || (init?.body && typeof init.body !== "string")) {
      return request(input, init);
    }

    const known = missing.get(name);
    if (known && now() < known.until) return restore(known.answer);

    const load = async () => {
      const response = await request(input, init);
      if (response.status !== 404) return response;
      const answer = await store(response);
      if (answer.body.includes("PGRST202")) missing.set(name, { answer, until: now() + MISSING_MS });
      return restore(answer);
    };

    const published = await currentVersion(url.origin);
    if (published === null) return load();

    // A page and its title ask for the same lesson at the same moment; the database answers them once.
    const key = ["published-content.v1", published, url.href, headers.get("accept") ?? "", String(init?.body ?? "")];
    const asked = JSON.stringify(key);
    let answer = asking.get(asked);
    if (!answer) {
      answer = readOnce(key, load).finally(() => asking.delete(asked));
      asking.set(asked, answer);
    }
    return restore(await answer);
  };
}
