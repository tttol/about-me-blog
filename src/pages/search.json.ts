import { render } from 'astro:content';
import { getSortedPosts } from '../utils/blog-posts';

export type SearchArticle = {
    readonly href: string;
    readonly title: string;
    readonly text: string;
};

export async function GET(): Promise<Response> {
    const posts = await getSortedPosts();
    const articles = await Promise.all(posts.map(async (post): Promise<SearchArticle> => {
        const { remarkPluginFrontmatter } = await render(post);
        return {
            href: `/blog/${post.id}/`,
            title: post.data.title,
            text: [post.data.description, remarkPluginFrontmatter.searchText].join(' ').trim(),
        };
    }));
    return Response.json(articles);
}
