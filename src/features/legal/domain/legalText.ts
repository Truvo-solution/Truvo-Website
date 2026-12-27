export interface LegalSpan {
  _type: 'span';
  _key: string;
  text: string;
  marks: string[];
}

/** Portable Text, the format Sanity Studio edits. */
export interface LegalBlock {
  _type: 'block';
  _key: string;
  style: string;
  listItem?: string;
  level?: number;
  markDefs: { _key: string; _type: string; href?: string }[];
  children: LegalSpan[];
}

const LINK = /\[([^\]]+)\]\(([^)]+)\)/;

/** Turns plain lines into blocks: "## " is a heading, "- " a bullet, [text](address) a link. */
export function toLegalBlocks(source: string): LegalBlock[] {
  return source
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const heading = line.startsWith('## ');
      const bullet = line.startsWith('- ');
      const markDefs: LegalBlock['markDefs'] = [];
      const children: LegalSpan[] = [];
      const add = (text: string, marks: string[] = []) => {
        if (text)
          children.push({ _type: 'span', _key: `b${index}s${children.length}`, text, marks });
      };

      let rest = heading ? line.slice(3) : bullet ? line.slice(2) : line;
      for (let match = LINK.exec(rest); match; match = LINK.exec(rest)) {
        const key = `b${index}l${markDefs.length}`;
        add(rest.slice(0, match.index));
        markDefs.push({ _key: key, _type: 'link', href: match[2]! });
        add(match[1]!, [key]);
        rest = rest.slice(match.index + match[0].length);
      }
      add(rest);

      return {
        _type: 'block' as const,
        _key: `b${index}`,
        style: heading ? 'h2' : 'normal',
        ...(bullet ? { listItem: 'bullet', level: 1 } : {}),
        markDefs,
        children,
      };
    });
}
