import { getCollection, type CollectionEntry } from 'astro:content';

/** List posts newest first, followed by posts without a publication date. */
export async function getSortedPosts(): Promise<CollectionEntry<'blog'>[]> {
    const posts = await getCollection('blog');
    return posts.sort((a, b) => (b.data.pubDate ?? '').localeCompare(a.data.pubDate ?? ''));
}
