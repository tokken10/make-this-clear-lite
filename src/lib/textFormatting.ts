export function formatAIResponseText(rawText: string): string {
  if (!rawText) {
    return '';
  }

  let text = rawText.replace(/\r\n/g, '\n');
  text = text.replace(
    /```(?:[\w+-]+\n)?([\s\S]*?)```/g,
    (_match, code: string) => {
      const cleaned = String(code ?? '')
        .replace(/\r\n/g, '\n')
        .trimEnd();
      return cleaned ? `\n${cleaned}\n` : '';
    },
  );
  text = text.replace(/`([^`]+)`/g, '$1');
  text = text.replace(/^(\s*)>+\s?/gm, '$1');
  text = text.replace(/^#{1,6}\s*/gm, '');
  text = text.replace(
    /^\s*((?:-\s?){3,}|(?:_\s?){3,}|(?:\*\s?){3,})\s*$/gm,
    '\n',
  );
  text = text.replace(
    /^(\s*)[-*+]\s+/gm,
    (_match, spaces: string) => `${spaces}• `,
  );
  text = text.replace(
    /^(\s*)(\d+)[.)]\s+/gm,
    (_match, spaces: string, number: string) => `${spaces}${number}. `,
  );
  text = text.replace(/(\*\*|__)(.*?)\1/g, '$2');
  text = text.replace(/(\*|_)(.*?)\1/g, '$2');
  text = text.replace(/~~(.*?)~~/g, '$1');
  text = text.replace(/\t/g, '  ');
  text = text.replace(/[ \t]+\n/g, '\n');
  text = text.replace(/\n{3,}/g, '\n\n');
  return text.trim();
}
