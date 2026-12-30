// The fields each text has. A missing required field, or an unknown one, stops the build.
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { defineCollection } from 'astro:content';

const line = z.string().trim().min(1);
// The last part of the page's address, when it isn't the folder's name
const address = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use lowercase letters, numbers and hyphens').optional();
// "welcome/en.md" becomes "welcome/en"
const generateId = ({ entry }: { entry: string }) => entry.replace(/\.\w+$/, '');

const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '*/*.md', generateId }),
  schema: ({ image }) =>
    z
      .strictObject({
        title: line,
        description: line,
        date: z.date(),
        updated: z.date().optional(),
        image: image().optional(),
        imageAlt: line.optional(),
        address,
      })
      .refine((post) => !post.image || post.imageAlt, {
        path: ['imageAlt'],
        message: 'required when the post has an image: say what the image shows',
      }),
});

const pages = defineCollection({
  loader: glob({ base: './src/content/pages', pattern: '*/*.md', generateId }),
  schema: z.strictObject({ title: line, description: line, address }),
});

const texts = defineCollection({
  loader: glob({ base: './src/i18n', pattern: '*.json', generateId }),
  schema: z.strictObject({
    languageName: line,
    site: z.strictObject({ name: line, description: line }),
    blog: z.strictObject({ title: line, description: line }),
    menu: z.array(z.strictObject({ label: line, page: line })),
    text: z.strictObject({
      skipToContent: line,
      mainMenu: line,
      chooseLanguage: line,
      latestPosts: line,
      allPosts: line,
      noPosts: line,
      updatedOn: line,
      contact: line,
      email: line,
      whatsapp: line,
      rss: line,
      notFoundTitle: line,
      notFoundText: line,
      backToHome: line,
    }),
  }),
});

export const collections = { posts, pages, texts };
