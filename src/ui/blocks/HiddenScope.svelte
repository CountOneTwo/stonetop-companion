<!-- Sets how the GM-only parts below are drawn (hiddenContext.ts): the book browser's GM switch. -->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import { provideHidden, type HiddenMode } from './hiddenContext'

  let { mode, children }: { mode: HiddenMode; children: Snippet } = $props()
  provideHidden(() => mode)
</script>

{@render children()}
