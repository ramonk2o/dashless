import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { entryAddress, languageRoutes, postsIn, textsOf } from '../../i18n';

export const getStaticPaths = languageRoutes;

export const GET: APIRoute<{ language: string }> = async ({ props, site }) => {
  const { language } = props;
  const texts = await textsOf(language);
  const posts = await postsIn(language);
  return rss({
    title: texts.site.name,
    description: texts.site.description,
    site: site!,
    customData: `<language>${language}</language>`,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: entryAddress(post),
    })),
  });
};
