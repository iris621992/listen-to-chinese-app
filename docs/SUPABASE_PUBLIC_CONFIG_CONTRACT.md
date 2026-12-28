# Supabase public configuration contract

The browser and non-privileged server client use only:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` name is not part of the application
configuration contract and is not accepted as a fallback.

Publishable keys are opaque, so their exact project pairing cannot be derived
from source text; PMD-5/PMD-7 must bind and verify the pair without recording it.

Placeholders in `.env.example` are intentionally empty. Never put real key values,
database passwords, connection strings, access tokens, `service_role`, or secret
keys in source, documentation, pull requests, logs, or browser-visible variables.

## Reading published lessons

The web server also uses `LEARNER_SITE_KEY`, a server-only random value that the
database knows by its SHA-256 hash. It lets this site read published lessons and
practice questions, which visitors and signed-in learners cannot read from the
Data API directly. It gives no access to accounts, drafts or saved items. Set it
as a sensitive variable, one value per database, and never give it a
`NEXT_PUBLIC_` name. Without it the server reads as an ordinary visitor.

`lib/supabase/contentAccess.ts` holds the only reads that may be kept and shown
to every reader. Everything else is read again for each request.
