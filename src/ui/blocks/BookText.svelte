<!--
  A piece of book text in the current language, with the book's bold and italic kept.
  Falls back to English where there is no German; "show English original" shows English everywhere.
-->
<script lang="ts">
  import { textIn, type LocalizedText } from '../../core/model'
  import { bookLanguage } from '../../texts/language.svelte'
  import { bookMarkupToHtml } from './bookMarkup'

  let { text }: { text: LocalizedText } = $props()
  // Safe: bookMarkupToHtml escapes everything but <b> and <i>.
  const html = $derived(bookMarkupToHtml(textIn(text, bookLanguage())))
</script>

{@html html}
