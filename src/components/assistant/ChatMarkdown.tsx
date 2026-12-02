import React from 'react';

/**
 * Renders the light Markdown eStudy AI writes (paragraphs, **bold**, *italic*, lists, links)
 * as React elements. Nothing is injected as HTML.
 */
export const ChatMarkdown: React.FC<{ text: string }> = ({ text }) => {
  const blocks: React.ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push(<p key={blocks.length}>{renderInline(paragraph.join('\n'))}</p>);
    paragraph = [];
  };
  const flushList = () => {
    if (!list) return;
    const items = list.items.map((item, index) => <li key={index}>{renderInline(item)}</li>);
    blocks.push(list.ordered
      ? <ol key={blocks.length} className="list-decimal space-y-1 pl-5">{items}</ol>
      : <ul key={blocks.length} className="list-disc space-y-1 pl-5">{items}</ul>);
    list = null;
  };

  for (const rawLine of text.replace(/\r\n/g, '\n').split('\n')) {
    const line = rawLine.trimEnd();
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    const heading = line.match(/^\s*#{1,6}\s+(.*)$/);

    if (!line.trim()) {
      flushParagraph();
      flushList();
    } else if (bullet || numbered) {
      flushParagraph();
      const ordered = Boolean(numbered);
      if (list && list.ordered !== ordered) flushList();
      if (!list) list = { ordered, items: [] };
      list.items.push((bullet || numbered)![1]);
    } else if (heading) {
      flushParagraph();
      flushList();
      blocks.push(<p key={blocks.length} className="font-bold">{renderInline(heading[1])}</p>);
    } else if (list && /^\s{2,}/.test(rawLine)) {
      list.items[list.items.length - 1] += ` ${line.trim()}`;
    } else {
      flushList();
      paragraph.push(line);
    }
  }
  flushParagraph();
  flushList();

  return <div className="space-y-2 break-words">{blocks}</div>;
};

const INLINE_PATTERN = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s)]+|\*[^*\s][^*]*\*)/g;

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(INLINE_PATTERN)) {
    const token = match[0];
    const index = match.index ?? 0;
    if (index > lastIndex) nodes.push(...withLineBreaks(text.slice(lastIndex, index), nodes.length));
    if (token.startsWith('**')) {
      nodes.push(<strong key={nodes.length} className="font-bold">{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('[')) {
      const [, label, url] = token.match(/^\[([^\]]+)\]\((.+)\)$/)!;
      nodes.push(<ChatLink key={nodes.length} url={url} label={label} />);
    } else if (token.startsWith('http')) {
      const url = token.replace(/[.,;:!?]+$/, '');
      nodes.push(<ChatLink key={nodes.length} url={url} label={url} />);
      if (url.length < token.length) nodes.push(token.slice(url.length));
    } else {
      nodes.push(<em key={nodes.length}>{token.slice(1, -1)}</em>);
    }
    lastIndex = index + token.length;
  }
  if (lastIndex < text.length) nodes.push(...withLineBreaks(text.slice(lastIndex), nodes.length));
  return nodes;
}

function withLineBreaks(text: string, keyStart: number): React.ReactNode[] {
  return text.split('\n').flatMap((part, index) =>
    index === 0 ? [part] : [<br key={`br-${keyStart}-${index}`} />, part]);
}

const ChatLink: React.FC<{ url: string; label: string }> = ({ url, label }) => (
  <a
    href={url}
    target="_blank"
    rel="noopener noreferrer"
    className="font-semibold text-[#0045F9] underline underline-offset-2 break-all"
  >
    {label}
  </a>
);
