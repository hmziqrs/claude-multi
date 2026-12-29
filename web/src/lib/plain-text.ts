export function plainText(markdown: string): string {
  return markdown
    .replace(/```[^\n]*\n([\s\S]*?)```/g, (_match, code: string) => {
      const text = code
        .split("\n")
        .filter((line) => !/^\s*#\s+/.test(line))
        .join(" ")
        .trim();
      return text ? ` ${text}. ` : " ";
    })
    .replace(/^#{1,6}\s+(.+)$/gm, (_match, heading: string) =>
      /[.!?:]$/.test(heading) ? `${heading} ` : `${heading}. `,
    )
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}>\s?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*([-*_])\1{2,}\s*$/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}
