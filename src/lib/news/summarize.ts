const ENTITY_MAP: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

export function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&#(\d+);/g, (_, code: string) => {
      const num = Number(code);
      return Number.isFinite(num) ? String.fromCodePoint(num) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => {
      const num = Number.parseInt(code, 16);
      return Number.isFinite(num) ? String.fromCodePoint(num) : "";
    })
    .replace(/&([a-z]+);/gi, (match, name: string) => ENTITY_MAP[name.toLowerCase()] ?? match);
}

export function stripHtml(value: string): string {
  return decodeHtmlEntities(value)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function splitTitleAndSource(rawTitle: string): { title: string; sourceName: string | null } {
  const cleaned = stripHtml(rawTitle);
  const match = /^(.*)\s[-–—]\s(.+)$/.exec(cleaned);
  if (!match) {
    return { title: cleaned, sourceName: null };
  }
  return {
    title: match[1].trim(),
    sourceName: match[2].trim() || null,
  };
}

export function summarizeNewsText(rawDescription: string, title: string, maxLength = 140): string {
  const plain = stripHtml(rawDescription);
  const normalizedTitle = stripHtml(title);
  let text = plain;

  if (normalizedTitle && text.startsWith(normalizedTitle)) {
    text = text.slice(normalizedTitle.length).trim();
  }

  // Google News cluster descriptions often concatenate many headlines.
  if (!text || text.length < 18 || looksLikeHeadlineList(text, normalizedTitle)) {
    return `${normalizedTitle}에 대한 최신 보도입니다. 의견이 갈릴 수 있는 내용이니 원문에서 확인해 보세요.`.slice(
      0,
      maxLength,
    );
  }

  const sentence = text.split(/(?<=[.!?。…])\s+/)[0] ?? text;
  if (sentence.length <= maxLength) {
    return sentence;
  }
  const clipped = sentence.slice(0, maxLength - 1);
  const boundary = Math.max(clipped.lastIndexOf(" "), clipped.lastIndexOf("·"));
  return `${(boundary > 40 ? clipped.slice(0, boundary) : clipped).trim()}…`;
}

function looksLikeHeadlineList(text: string, title: string): boolean {
  if (title && text.includes(title) && text.length > title.length + 40) {
    return true;
  }
  const chunks = text.split(/\s{2,}|\s[-–—]\s/).filter(Boolean);
  return chunks.length >= 4;
}

export function extractImageFromHtml(raw: string): string | null {
  const decoded = decodeHtmlEntities(raw);
  const match =
    /<img[^>]+src=["']([^"']+)["']/i.exec(decoded) ??
    /url\(["']?(https?:\/\/[^"')]+)["']?\)/i.exec(decoded);
  const url = match?.[1]?.trim() ?? null;
  if (!url || !/^https?:\/\//i.test(url)) {
    return null;
  }
  return url;
}
