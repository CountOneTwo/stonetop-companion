// Turns a book text into safe HTML: everything is escaped except the book's own <b> and <i> markup.
// Line breaks become <br>. Used by BookText.svelte only.

/** Escapes a book text but keeps <b>, </b>, <i>, </i>; line breaks become <br>. */
export function bookMarkupToHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/&lt;(\/?)(b|i)&gt;/g, '<$1$2>')
    .replace(/\n/g, '<br>')
}
