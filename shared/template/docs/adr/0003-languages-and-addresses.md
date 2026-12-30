# 3. The main language has no prefix

**Context:** readers and search engines need one lasting address for each text in each language.

**Decision:** the main language, the first in `site.config.json`, has no prefix (`/blog/`). The others do (`/en/blog/`). The reader switches language by a link, never by an automatic redirect. A text without a translation appears only in its own language.

**Consequences:** a language can be added without changing any address. Changing the main language changes the addresses, so it's avoided.
