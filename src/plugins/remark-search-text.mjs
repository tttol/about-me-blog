import { visit } from 'unist-util-visit';

/** Collect searchable prose and code while the Markdown and MDX nodes are still available. */
export function remarkSearchText() {
    return (tree, file) => {
        const fragments = [];
        visit(tree, ['text', 'inlineCode', 'code'], (node) => {
            fragments.push(node.value);
        });
        file.data.astro.frontmatter.searchText = fragments.join(' ').replace(/\s+/gu, ' ').trim();
    };
}
