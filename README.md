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

GitHub Actions generates [pubDate.json](src/data/pubDate.json) in the build
workspace from the first-parent history of `main`. New posts use the commit time
of the merge that introduced them, in Japan (JST). Existing registry dates take
priority. The workflow does not push changes back to the repository.
Keep `pubDate` out of MDX frontmatter.

Keys are paths relative to `src/content/blog/` without the file extension.
For example, `notes/hello.mdx` uses `notes/hello`. Dates are ISO 8601 timestamps
with a `+09:00` offset. Historical date-only values retain their original precision.
Edits and Git-detected renames preserve publication dates. If a rename also
rewrites most of a post, set the original date under the new key in the same PR.

Local builds display posts missing from the registry last, without dates.
To reproduce deployment dates, run `node scripts/publish-posts.mjs` in a full
checkout of `main` before building. This updates the local registry.
Run `node --test scripts/publish-posts.test.mjs` to test the date rules.
