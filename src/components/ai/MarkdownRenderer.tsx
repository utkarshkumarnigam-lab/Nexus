import React, { useMemo } from 'react';
import DOMPurify from 'dompurify';
import { cn } from '@/utils';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/**
 * Lightweight markdown renderer with DOMPurify XSS sanitization.
 * Handles: headings, bold, italic, inline code, code blocks,
 * bullet lists, numbered lists, blockquotes, horizontal rules.
 */
export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className }) => {
  const rendered = useMemo(() => {
    const html = renderMarkdown(content);
    // Sanitize output: strip any injected scripts/event handlers/data URIs
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS: [
        'p', 'br', 'strong', 'em', 'code', 'pre',
        'h1', 'h2', 'h3', 'ul', 'ol', 'li',
        'blockquote', 'hr', 'span',
      ],
      ALLOWED_ATTR: ['class'],
      FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick'],
      FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input'],
    });
  }, [content]);

  return (
    <div
      className={cn('prose-nexus text-sm text-[var(--txt)] leading-relaxed', className)}
      dangerouslySetInnerHTML={{ __html: rendered }}
    />
  );
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInline(text: string): string {
  return escapeHtml(text)
    // Bold+italic ***text***
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    // Bold **text**
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    // Italic *text*
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    // Inline code `code`
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
}

function renderMarkdown(md: string): string {
  const lines = md.split('\n');
  const html: string[] = [];
  let inCodeBlock = false;
  let codeLang = '';
  let codeLines: string[] = [];
  let inList = false;
  let listType = '';

  const flushList = () => {
    if (inList) {
      html.push(`</${listType}>`);
      inList = false;
      listType = '';
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Code blocks
    if (line.startsWith('```')) {
      if (!inCodeBlock) {
        flushList();
        inCodeBlock = true;
        codeLang = line.slice(3).trim();
        codeLines = [];
      } else {
        inCodeBlock = false;
        const escaped = codeLines.map(escapeHtml).join('\n');
        html.push(`<pre class="code-block"><code${codeLang ? ` class="lang-${escapeHtml(codeLang)}"` : ''}>${escaped}</code></pre>`);
        codeLines = [];
        codeLang = '';
      }
      continue;
    }
    if (inCodeBlock) { codeLines.push(line); continue; }

    // HR
    if (/^---+$/.test(line.trim())) { flushList(); html.push('<hr class="md-hr" />'); continue; }

    // Headings
    const h3 = line.match(/^###\s+(.+)/);
    const h2 = line.match(/^##\s+(.+)/);
    const h1 = line.match(/^#\s+(.+)/);
    if (h1) { flushList(); html.push(`<h1 class="md-h1">${renderInline(h1[1])}</h1>`); continue; }
    if (h2) { flushList(); html.push(`<h2 class="md-h2">${renderInline(h2[1])}</h2>`); continue; }
    if (h3) { flushList(); html.push(`<h3 class="md-h3">${renderInline(h3[1])}</h3>`); continue; }

    // Bullet list
    const bullet = line.match(/^[-*]\s+(.+)/);
    if (bullet) {
      if (!inList || listType !== 'ul') { flushList(); html.push('<ul class="md-ul">'); inList = true; listType = 'ul'; }
      html.push(`<li class="md-li">${renderInline(bullet[1])}</li>`);
      continue;
    }

    // Numbered list
    const numbered = line.match(/^\d+\.\s+(.+)/);
    if (numbered) {
      if (!inList || listType !== 'ol') { flushList(); html.push('<ol class="md-ol">'); inList = true; listType = 'ol'; }
      html.push(`<li class="md-li">${renderInline(numbered[1])}</li>`);
      continue;
    }

    // Blank line
    if (line.trim() === '') { flushList(); html.push('<br />'); continue; }

    // Block quote
    if (line.startsWith('> ')) {
      flushList();
      html.push(`<blockquote class="md-blockquote">${renderInline(line.slice(2))}</blockquote>`);
      continue;
    }

    // Paragraph
    flushList();
    html.push(`<p class="md-p">${renderInline(line)}</p>`);
  }

  flushList();
  return html.join('');
}
