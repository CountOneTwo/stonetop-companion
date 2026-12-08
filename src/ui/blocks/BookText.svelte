<!--
  A piece of book text in the current language, with the book's bold and italic kept.
  Falls back to English where there is no German; "show English original" shows English everywhere.
  On a character's sheet, "4+Prosperity" gets its sum from the Prosperity ticked on the Inventory
  (Outfit, Recover; decided 2026-12-06).
-->
<script lang="ts">
  import { textIn, type LocalizedText } from '../../core/model'
  import { bookLanguage } from '../../texts/language.svelte'
  import { bookMarkupToHtml } from './bookMarkup'
  import { prosperityOf, withProsperitySums } from '../../core/load'
  import { useSheet } from './sheetContext'

  let { text }: { text: LocalizedText } = $props()
  // Safe: bookMarkupToHtml escapes everything but <b> and <i>.
  const sheet = useSheet()
  const prosperity = $derived(sheet?.playbookId ? prosperityOf(sheet.values) : undefined)
  const html = $derived(bookMarkupToHtml(withProsperitySums(textIn(text, bookLanguage()), prosperity)))
</script>

<span class="book-text">{@html html}</span>
