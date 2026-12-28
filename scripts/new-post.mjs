import fs from 'fs';

const title = process.argv[2] || 'New Post';
const slug = title.toLowerCase().replace(/\s+/g, '-');

const content = `---
title: '${title}'
description: ''
---

`;

fs.writeFileSync(`src/content/blog/${slug}.mdx`, content);
console.log(`Created: src/content/blog/${slug}.mdx`);
