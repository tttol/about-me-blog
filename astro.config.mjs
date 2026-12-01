// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import remarkBreaks from 'remark-breaks';
import rehypeRaw from 'rehype-raw';
import { defineConfig } from 'astro/config';
import { remarkGitHubCode } from './src/plugins/remark-github-code.mjs';
import { remarkMermaid } from './src/plugins/remark-mermaid.mjs';

// https://astro.build/config
export default defineConfig({
	site: 'https://blog.about-tttol.link',
	integrations: [
		mdx({
			rehypePlugins: [rehypeRaw],
		}),
		sitemap(),
	],
	markdown: {
		remarkPlugins: [remarkBreaks, remarkMermaid, remarkGitHubCode],
	},
});
