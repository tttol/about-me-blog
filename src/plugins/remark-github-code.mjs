import { basename, extname } from 'node:path';
import { githubIconPath } from '../github-icon.mjs';

/** @typedef {import('mdast').Root} Root */
/** @typedef {import('vfile').VFile} VFile */
/** @typedef {import('mdast').Link} Link */

function parseGitHubCodeLink(href) {
    if (/\s/.test(href)) return;

    const url = URL.canParse(href) ? new URL(href) : null;
    if (url?.origin !== 'https://github.com' || url.username || url.password) return;

    const blob = /^\/([\w.-]+\/[\w.-]+)\/blob\/(.+\/.+)$/.exec(url.pathname);
    const range = /^#L([1-9]\d*)(?:-L([1-9]\d*))?$/.exec(url.hash);
    if (!blob || (url.hash && !range)) return;

    const [, repository, refAndPath] = blob;
    const start = range ? Number(range[1]) : 1;
    const end = range ? Number(range[2] ?? range[1]) : undefined;
    if (end !== undefined && (!Number.isSafeInteger(end) || start > end)) return;

    const filename = basename(refAndPath);
    return {
        rawUrl: `https://raw.githubusercontent.com/${repository}/${refAndPath}`,
        filename,
        language: extname(filename).slice(1).toLowerCase(),
        start,
        end,
    };
}

/**
 * Wraps the highlighted code with a source caption and a keyboard-scrollable viewport.
 * @param {Link} link
 * @param {NonNullable<ReturnType<typeof parseGitHubCodeLink>>} snippet
 * @param {string[]} lines
 * @returns {import('mdast').Blockquote}
 */
function createCodeCard(link, snippet, lines) {
    const filename = decodeURIComponent(snippet.filename);
    const lineLabel = snippet.start === snippet.end ? snippet.start : `${snippet.start}–${snippet.end}`;
    const sourceLabel = snippet.end === undefined ? filename : `${filename}:${lineLabel}`;
    return {
        type: 'blockquote',
        data: {
            hName: 'figure',
            hProperties: {
                className: ['github-code'],
                style: `counter-reset: github-line ${snippet.start - 1}`,
            },
        },
        children: [
            {
                type: 'paragraph',
                data: { hName: 'figcaption' },
                children: [{
                    ...link,
                    children: [
                        {
                            type: 'emphasis',
                            children: [],
                            data: {
                                hName: 'svg',
                                hProperties: {
                                    viewBox: '0 0 16 16',
                                    ariaHidden: 'true',
                                    width: 16,
                                    height: 16,
                                },
                                hChildren: [{
                                    type: 'element',
                                    tagName: 'path',
                                    properties: { fill: 'currentColor', d: githubIconPath },
                                    children: [],
                                }],
                            },
                        },
                        { type: 'text', value: `${sourceLabel} on GitHub` },
                    ],
                }],
            },
            {
                type: 'blockquote',
                data: {
                    hName: 'div',
                    hProperties: {
                        className: ['github-code-scroll'],
                        tabIndex: 0,
                        role: 'region',
                        ariaLabel: `${filename} source code`,
                    },
                },
                children: [{
                    type: 'code',
                    lang: snippet.language === 'gradle' ? 'groovy' : snippet.language || null,
                    value: lines.slice(snippet.start - 1, snippet.end).join('\n'),
                }],
            },
        ],
    };
}

/**
 * Expands standalone GitHub file URLs into scrollable code cards during compilation.
 * The original link remains available if GitHub cannot supply the requested lines.
 * @returns {(tree: Root, file: VFile) => Promise<void>}
 */
export function remarkGitHubCode() {
    return async (tree, file) => {
        const sources = new Map();
        tree.children = await Promise.all(tree.children.map(async (node) => {
            if (node.type !== 'paragraph' || node.children.length !== 1) return node;

            const [child] = node.children;
            if (child.type !== 'link' && child.type !== 'text') return node;

            const href = child.type === 'link' ? child.url : child.value;
            const snippet = parseGitHubCodeLink(href);
            if (!snippet) return node;

            /** @type {Link} */
            const link = {
                type: 'link',
                url: href,
                title: child.type === 'link' ? child.title : undefined,
                children: child.type === 'link' ? child.children : [child],
                data: { hProperties: { target: '_blank', rel: ['noopener'] } },
            };

            try {
                let source = sources.get(snippet.rawUrl);
                if (!source) {
                    source = fetch(snippet.rawUrl, {
                        redirect: 'error',
                        signal: AbortSignal.timeout(5000),
                    }).then(async (response) => {
                        if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}`);

                        const text = new TextDecoder('utf-8', { fatal: true }).decode(await response.arrayBuffer());
                        if (text.includes('\0')) throw new Error('The GitHub file is not a text file');

                        const lines = text.split(/\r\n|\n|\r/);
                        if (lines.at(-1) === '') lines.pop();
                        return lines;
                    });
                    sources.set(snippet.rawUrl, source);
                }

                const lines = await source;
                if (snippet.end !== undefined && snippet.end > lines.length) {
                    throw new Error('The requested lines exceed the file length');
                }

                return createCodeCard(link, snippet, lines);
            } catch (error) {
                const reason = error instanceof Error ? error.message : String(error);
                file.message(`Could not embed GitHub code: ${reason}`, child, 'remark-github-code');
                return { ...node, children: [link] };
            }
        }));
    };
}
