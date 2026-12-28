# about-me-blog
This is my blog site. <br/>
https://blog.about-tttol.link/

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run new "Title"` | Create a new blog post |

### Create a new post
```bash
npm run new "My New Article"
```
This creates `src/content/blog/my-new-article.mdx` with a title and an empty description.
Run `npm run dev` to preview an unpublished post without a publication date.

## Publish

When a PR merges or you push directly to `main`, GitHub Actions records the push
time in Japan (JST) for each new post in [pubDate.json](src/data/pubDate.json).
The workflow commits only the registry and requires permission to push to `main`.
Keep `pubDate` out of MDX frontmatter.

Keys are paths relative to `src/content/blog/` without the file extension.
For example, `notes/hello.mdx` uses `notes/hello`. Dates are ISO 8601 timestamps
with a `+09:00` offset. Historical date-only values retain their original precision.
Edits and Git-detected renames preserve publication dates. If a rename also
rewrites most of a post, move its JSON key in the same PR to retain its date.

Posts missing from the registry appear after dated posts without a publication date in both development and production.
Run `node --test scripts/publish-posts.test.mjs` to test the date rules.
