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

export function summarizeNewsText(rawDescription: string, title: string, maxLength = 150): string {
  const plain = stripHtml(rawDescription);
  const normalizedTitle = stripHtml(title);
  let text = plain;

  if (normalizedTitle && text.startsWith(normalizedTitle)) {
    text = text.slice(normalizedTitle.length).trim();
  }

  if (!text || text.length < 12) {
    return `${normalizedTitle}에 대한 최신 기사입니다. 의견이 갈릴 수 있는 주제니 원문을 보고 토론해 보세요.`.slice(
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

export function guessSourceName(url: string, fallback = "언론사"): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (!host) {
      return fallback;
    }
    return host;
  } catch {
    return fallback;
  }
}
