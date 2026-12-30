// Languages, addresses and translations. The languages are in site.config.json; the first is the main one.
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import config from '../../site.config.json';

export const languages: string[] = config.languages;
export const mainLanguage = languages[0]!;

/** Address of each existing version of a page, by language. */
export type Translations = Record<string, string>;

type Entry = CollectionEntry<'posts'> | CollectionEntry<'pages'>;

/** The main language has no prefix; the others do. */
export function address(language: string, path = ''): string {
  return `/${language === mainLanguage ? '' : `${language}/`}${path}`;
}

/** One route per language, for the pages every language has. */
export function languageRoutes() {
  return languages.map((language) => ({
    params: { language: language === mainLanguage ? undefined : language },
    props: { language },
  }));
}

export async function textsOf(language: string) {
  const entry = await getEntry('texts', language);
  if (!entry) throw new Error(`Missing file: src/i18n/${language}.json`);
  return entry.data;
}

/** "welcome/en" is the English version of "welcome". */
export function splitId(entry: Entry) {
  const [name, language] = entry.id.split('/') as [string, string];
  return { name, language };
}

export function entryAddress(entry: Entry): string {
  const { name, language } = splitId(entry);
  if (entry.collection === 'pages' && name === 'home') return address(language);
  const folder = entry.collection === 'posts' ? 'blog/' : '';
  return address(language, `${folder}${entry.data.address ?? name}/`);
}

export async function translationsOf(entry: Entry): Promise<Translations> {
  const { name } = splitId(entry);
  const entries: Entry[] = await getCollection(entry.collection);
  const versions = entries.filter((other) => splitId(other).name === name);
  return Object.fromEntries(versions.map((version) => [splitId(version).language, entryAddress(version)]));
}

/** For the pages every language has: home, post list. */
export function everyLanguage(path = ''): Translations {
  return Object.fromEntries(languages.map((language) => [language, address(language, path)]));
}

/** Posts written in this language, newest first. */
export async function postsIn(language: string) {
  const posts = await getCollection('posts', (post) => splitId(post).language === language);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf() || a.id.localeCompare(b.id));
}

export async function menuOf(language: string) {
  const { menu } = await textsOf(language);
  return Promise.all(
    menu.map(async ({ label, page }) => {
      if (page === 'blog') return { label, href: address(language, 'blog/') };
      const entry = await getEntry('pages', `${page}/${language}`);
      if (!entry) {
        throw new Error(`src/i18n/${language}.json: the menu item "${label}" points to the page "${page}", which has no src/content/pages/${page}/${language}.md`);
      }
      return { label, href: entryAddress(entry) };
    }),
  );
}

export function formatDate(date: Date, language: string): string {
  return new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(date);
}
