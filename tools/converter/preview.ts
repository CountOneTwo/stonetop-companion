// Builds a readable HTML page from the converted entries, to check the converter's work by eye.
// The page is plain HTML (no app code), published with the app at /content-preview.html.
import { textIn, type Block, type Entry, type LanguageCode, type LocalizedText } from '../../src/core/model'
import type { Flag } from './flags'

/** The language the page is rendered in (step 1.2e: an English and a German page). */
let language: LanguageCode = 'en'

/** A text in the page's language; English shown instead of missing German is marked. */
function tx(text: LocalizedText): string {
  if (language === 'de' && text.de === undefined && text.en.trim()) return `<span class="en-fallback">${html(text.en)}</span>`
  return html(textIn(text, language))
}

/** An entry's name in the page's language, without markup. */
function nameOf(entry: Entry | undefined): string | undefined {
  return entry ? textIn(entry.name, language) : undefined
}

/** Escapes text but keeps the book's <b> and <i> markup; line breaks become <br>. */
function html(text: string): string {
  return text
    .replace(/&(?!lt;)/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/&lt;(\/?)(b|i)&gt;/g, '<$1$2>')
    .replace(/\n/g, '<br>')
}

function plain(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function renderBlocks(blocks: Block[], entries: Map<string, Entry>): string {
  // Hidden parts (an arcanum's second side) are shown, but marked: the GM reveals them in the app.
  return blocks
    .map((block) => (block.appExtra ? `<div class="app-extra" title="not in the book: added by the app">${renderBlock(block, entries)}</div>` : block.hidden ? `<div class="hidden-part" title="hidden until the GM reveals it">${renderBlock(block, entries)}</div>` : renderBlock(block, entries)))
    .join('\n')
}

function ruleData(label: string, body: string): string {
  return `<div class="rule"><span class="rule-label">${label}</span>${body}</div>`
}

function renderBlock(block: Block, entries: Map<string, Entry>): string {
  switch (block.type) {
    case 'text':
      switch (block.style) {
        case 'heading':
          return `<h3>${tx(block.text)}</h3>`
        case 'bullet':
          return `<p class="bullet">${tx(block.text)}</p>`
        case 'question':
          return `<p class="question">${tx(block.text)}</p>`
        case 'step':
          return `<p class="step"><span class="step-number">${block.number}</span>${tx(block.text)}</p>`
        case 'requirement':
          return `<p class="requirement">${tx(block.text)}</p>`
        default:
          return `<p>${tx(block.text)}</p>`
      }
    case 'trigger':
      return ruleData('trigger', tx(block.text))
    case 'roll':
      return ruleData(
        'roll',
        [...block.stats.map((s) => `+${s}`), ...(block.allowNoStat ? ['+nothing'] : []), ...(block.steadingStat ? [`+${block.steadingStat} (steading)`] : [])].join(' or '),
      )
    case 'results': {
      const rows = [
        ['10+', block.strongHit],
        ['7–9', block.weakHit],
        ['6-', block.miss],
        ['either way', block.eitherWay],
      ]
        .filter(([, text]) => text)
        .map(([band, text]) => `<tr><th>${band}</th><td>${tx(text as LocalizedText)}</td></tr>`)
        .join('')
      const list = block.list ? `<ul>${block.list.map((item) => `<li>${tx(item)}</li>`).join('')}</ul>` : ''
      return ruleData('results', `<table>${rows}</table>${list}`)
    }
    case 'hold':
      return ruleData(
        'hold',
        `<b>${tx(block.name)}</b>: 10+ → ${block.gain.strongHit}, 7–9 → ${block.gain.weakHit}` +
          (block.gainNote ? ` <span class="note">(${tx(block.gainNote)})</span>` : '') +
          (block.spendOptions.length ? `<br>spend on: ${block.spendOptions.map((o) => tx(o)).join(' · ')}` : '') +
          (block.lostWhen ? `<br>lost: ${tx(block.lostWhen)}` : ''),
      )
    case 'checkbox': {
      const rule = block.rule
      const parts = [
        block.timesTakeable && `can be taken ${block.timesTakeable}×`,
        rule?.minimumLevel && `level ${rule.minimumLevel}+`,
        rule?.requiresPlaybook && `playbook ${rule.requiresPlaybook}`,
        rule?.requiresStat && `${rule.requiresStat.stat} +${rule.requiresStat.minimum}`,
        ...(rule?.requires ?? []).map((id) => `<a href="#${plain(id)}">${plain(nameOf(entries.get(id)) ?? id)}</a>`),
        rule?.requiresOneOf && `one of ${rule.requiresOneOf.map((id) => `<a href="#${plain(id)}">${plain(nameOf(entries.get(id)) ?? id)}</a>`).join(' / ')}`,
        rule?.requiresAllMarks && `all marks of <a href="#${plain(rule.requiresAllMarks)}">${plain(nameOf(entries.get(rule.requiresAllMarks)) ?? rule.requiresAllMarks)}</a>`,
        rule?.replaces && `replaces <a href="#${plain(rule.replaces)}">${plain(nameOf(entries.get(rule.replaces)) ?? rule.replaces)}</a>`,
      ].filter(Boolean)
      return `<p class="checkbox">${block.startsChecked ? '☑' : '☐'} ${tx(block.label)}${
        parts.length ? ` ${ruleData('rule', parts.join(' · '))}` : ''
      }</p>`
    }
    case 'choice': {
      const range = block.minimumPick !== undefined ? `pick ${block.minimumPick}–${block.pick}` : `pick ${block.pick}`
      const options = block.options
        .map(
          (option) =>
            `<div class="option"><div class="option-label">${option.startsChecked ? '☑' : '☐'} ${tx(option.label)} <code>${plain(option.id)}</code>${
              option.alsoTicks ? ` <span class="note">(also ticks: ${option.alsoTicks.options.map(plain).join(', ')}${
                option.alsoTicks.writes ? `, writing "${tx(option.alsoTicks.writes)}"` : ''
              })</span>` : ''
            }</div>${
              option.details ? `<div class="details">${renderBlocks(option.details, entries)}</div>` : ''
            }</div>`,
        )
        .join('')
      return `<fieldset><legend>${tx(block.label)} <span class="note">(${range}${block.addsToInventory ? '; picks go into the inventory' : ''})</span> <code>${plain(block.id)}</code></legend>${options}</fieldset>`
    }
    case 'track':
      return `<p class="track">${tx(block.label)}: ${
        block.style === 'boxes' ? (block.maximum ? '◇'.repeat(block.maximum) : '◇ ◇ ◇ … <span class="note">(how many?)</span>') : `___${block.maximum ? ` / ${block.maximum}` : ''}`
      }</p>`
    case 'fill-in':
      return `<p class="fill-in">${tx(block.label)} ________________</p>`
    case 'stats': {
      const rows = [
        block.valuesToAssign && ['Values to assign', block.valuesToAssign.map((v) => (v >= 0 ? `+${v}` : `${v}`)).join(', ')],
        block.damageDie && ['Damage', block.damageDie],
        block.baseHp && ['Base HP', String(block.baseHp)],
        block.armor !== undefined && ['Armor', String(block.armor)],
        block.debilities && ['Debilities', block.debilities.map((d) => `${textIn(d.label, language)} (${d.stats.join('/')})`).join(', ')],
      ].filter((row): row is string[] => Boolean(row))
      // A monster's damage rolls (rule data, CONTENT.md 5).
      const damage = block.damage?.length
        ? ruleData(
            'damage',
            block.damage
              .map((d) => `${d.label ? `${plain(textIn(d.label, language))}: ` : ''}<b>${d.dice}${d.bonus ? (d.bonus > 0 ? '+' : '') + d.bonus : ''}</b>${d.advantage ? ` with ${d.advantage}` : ''}${d.tags.length ? ` (${plain(d.tags.join(', '))})` : ''}${d.piercing ? `, ${d.piercing} piercing` : ''}`)
              .join(' · '),
          )
        : ''
      return `<table class="stats">${rows.map(([k, v]) => `<tr><th>${k}</th><td>${plain(v)}</td></tr>`).join('')}</table>${damage}`
    }
    case 'starting-moves': {
      const link = (id: string) => `<a href="#${plain(id)}">${plain(nameOf(entries.get(id)) ?? id)}</a>`
      const backgrounds = Object.entries(block.fromBackground ?? {}).map(
        ([option, given]) => `${plain(option)}: ${[...given.moves.map(link), ...(given.oneOf ?? []).map((g) => g.map(link).join(' or '))].join(', ')}`,
      )
      const parts = [
        block.moves.length && `start with ${block.moves.map(link).join(', ')}`,
        ...(block.oneOf ?? []).map((group) => `1 of ${group.map(link).join(' / ')}`),
        block.backgroundCount !== undefined && `${block.backgroundCount === 'all' ? 'all' : block.backgroundCount} from the background`,
        block.ofChoice && `${block.ofChoice} of the player's choice`,
        backgrounds.length && `background moves: ${backgrounds.join('; ')}`,
      ].filter(Boolean)
      return ruleData('starting moves', parts.join(' · '))
    }
    case 'repeat':
      return `<fieldset class="repeat"><legend>${tx(block.label)} <span class="note">(as many as the player likes; each one is a “${tx(block.itemLabel)}”)</span> <code>${plain(block.id)}</code></legend>${renderBlocks(block.blocks, entries)}</fieldset>`
    case 'entry-list':
      return `<p class="entry-list"><b>${tx(block.label)}:</b> ${block.entryIds
        .map((id) => `<a href="#${plain(id)}">${plain(nameOf(entries.get(id)) ?? id)}</a>`)
        .join(', ')}</p>`
    case 'item':
      return `<p class="item">${block.load ? '◇'.repeat(block.load) : ''} ${block.details ? tx(block.details) : ''} ${ruleData('item', `load ${block.load}${block.small ? ', small item' : ''}`)}</p>`
  }
}

function renderEntry(entry: Entry, entries: Map<string, Entry>): string {
  const page = entry.source.type === 'book' ? `Book ${entry.source.book}${entry.source.page ? `, p. ${entry.source.page}` : ''}` : 'custom'
  return `<section class="entry" id="${plain(entry.id)}">
<h2>${tx(entry.name)}</h2>
<p class="meta"><code>${plain(entry.id)}</code> · ${entry.kind} · ${page} · ${entry.tags.map(plain).join(', ')}</p>
${entry.kind === 'playbook' ? renderTotals(entry, entries) : ''}
${renderBlocks(entry.blocks, entries)}
</section>`
}

/** Totals for a playbook, so a gap stands out when comparing with the book (ACCURACY.md 2). */
function renderTotals(playbook: Entry, entries: Map<string, Entry>): string {
  const moves = playbook.blocks.flatMap((b) => (b.type === 'entry-list' ? b.entryIds : [])).map((id) => entries.get(id))
  const checkboxOf = (e: Entry | undefined) => e?.blocks.find((b) => b.type === 'checkbox')
  const starting = moves.filter((m) => {
    const box = checkboxOf(m)
    return box?.type === 'checkbox' && box.startsChecked
  })
  const choices = playbook.blocks.filter((b) => b.type === 'choice')
  const options = choices.reduce((sum, c) => sum + (c.type === 'choice' ? c.options.length : 0), 0)
  const withRoll = moves.filter((m) => m?.blocks.some((b) => b.type === 'roll')).length
  const withRule = moves.filter((m) => {
    const box = checkboxOf(m)
    return box?.type === 'checkbox' && box.rule
  }).length
  return `<p class="totals"><b>Totals:</b> ${moves.length} moves (${starting.length} starting: ${starting
    .map((m) => plain(nameOf(m) ?? ''))
    .join(', ')}; ${withRoll} with a roll; ${withRule} with requirements) · ${choices.length} choices with ${options} options</p>`
}

export type PreviewGroup ={ title: string; entries: Entry[] }

export function renderPreview(groups: PreviewGroup[], flags: Flag[], sourceNote: string, pageLanguage: LanguageCode = 'en', coverage?: { total: number; translated: number }): string {
  language = pageLanguage
  const all = new Map(groups.flatMap((g) => g.entries).map((e) => [e.id, e]))
  const otherPage = language === 'de' ? '<a href="content-preview.html">English</a> · <b>Deutsch</b>' : '<b>English</b> · <a href="content-preview-de.html">Deutsch</a>'
  const germanNote =
    language === 'de'
      ? `<p>German: machine translation by the source project, attached line by line to the English text (step 1.2e). ${coverage ? `${coverage.translated} of ${coverage.total} texts (${Math.round((100 * coverage.translated) / coverage.total)}%) have German; ` : ''}<span class="en-fallback">texts with a red underline</span> have none yet and stay English.</p>`
      : ''
  const flagList = flags.length
    ? `<ol>${flags
        .map(
          (f) =>
            `<li>${f.entryId ? `<a href="#${plain(f.entryId)}">${plain(nameOf(all.get(f.entryId)) ?? f.entryId)}</a>: ` : ''}${plain(
              f.message,
            )} <span class="note">${plain(f.file)}${f.line ? `:${f.line}` : ''}</span></li>`,
        )
        .join('')}</ol>`
    : '<p>None.</p>'
  const contents = groups
    .map((g) => `<p><b>${plain(g.title)}:</b> ${g.entries.map((e) => `<a href="#${plain(e.id)}">${plain(nameOf(e)!)}</a>`).join(', ')}</p>`)
    .join('')
  return `<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Content preview · Stonetop Companion</title>
<style>
  body { font-family: Georgia, serif; background: #faf8f3; color: #2b2520; max-width: 52rem; margin: 0 auto; padding: 1rem; line-height: 1.45; }
  header, .flags, .contents { font-family: system-ui, sans-serif; font-size: 0.9rem; }
  .flags { background: #fff6d6; border: 1px solid #e0c96b; border-radius: 6px; padding: 0.5rem 1rem; }
  .entry { background: #fff; border: 1px solid #ddd3c4; border-radius: 8px; padding: 0.5rem 1rem 1rem; margin: 1rem 0; }
  h2 { color: #7a5c3e; margin-bottom: 0; }
  h3 { color: #7a5c3e; border-bottom: 1px solid #ddd3c4; margin: 1.2rem 0 0.4rem; }
  .meta, .note { color: #8a7d6e; font-family: system-ui, sans-serif; font-size: 0.8rem; }
  code { font-size: 0.75rem; color: #8a7d6e; }
  .bullet { margin: 0.1rem 0 0.1rem 1.2rem; } .bullet::before { content: "• "; }
  .question { margin: 0.1rem 0 0.1rem 1.2rem; } .question::before { content: "? "; color: #7a5c3e; font-weight: bold; }
  .requirement { font-style: italic; color: #6b5a48; }
  .step-number { display: inline-block; background: #7a5c3e; color: #fff; border-radius: 50%; width: 1.4rem; text-align: center; margin-right: 0.4rem; font-family: system-ui; font-size: 0.8rem; }
  fieldset { border: 1px solid #ddd3c4; border-radius: 6px; margin: 0.5rem 0; }
  legend { font-weight: bold; color: #7a5c3e; }
  .option { margin: 0.3rem 0; } .option-label { font-weight: bold; }
  .details { margin-left: 1.4rem; font-size: 0.95rem; }
  .rule { font-family: system-ui, sans-serif; font-size: 0.8rem; border: 1px dashed #6a8caf; background: #f1f6fb; border-radius: 4px; padding: 0.2rem 0.5rem; margin: 0.3rem 0; }
  .rule-label { color: #fff; background: #6a8caf; border-radius: 3px; padding: 0 0.3rem; margin-right: 0.4rem; text-transform: uppercase; font-size: 0.7rem; }
  .rule table { border-collapse: collapse; margin-top: 0.2rem; } .rule th { text-align: left; vertical-align: top; padding-right: 0.5rem; white-space: nowrap; }
  p.checkbox .rule { display: inline-block; }
  table.stats th { text-align: left; padding-right: 1rem; }
  .totals { font-family: system-ui, sans-serif; font-size: 0.85rem; background: #f3efe6; border-radius: 4px; padding: 0.3rem 0.6rem; }
  body.hide-rules .rule { display: none; }
  .app-extra { border-left: 3px dotted #4a7a4a; padding-left: 0.6rem; background: #eef6ee; }
  .hidden-part { border-left: 3px dashed #b07a3a; padding-left: 0.6rem; background: #fbf4ea; }
  .en-fallback { text-decoration: underline wavy #c0504d; text-decoration-thickness: 1px; }
</style>
</head>
<body>
<header>
<h1>Content preview</h1>
<p>${otherPage}</p>
${germanNote}
<p>What the converter made from the book text. Book text as printed; <span class="rule"><span class="rule-label">rule data</span>blue boxes</span> are what the converter read out of it for dice and rule checks; <span class="hidden-part">parts with an orange line</span> are hidden until the GM reveals them; <span class="app-extra">parts with a green line</span> are not in the book and were added by the app.
<label><input type="checkbox" checked onchange="document.body.classList.toggle('hide-rules', !this.checked)"> show rule data</label></p>
<p>Text from <i>Stonetop</i> by Jeremy Strandberg, licensed <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. ${plain(sourceNote)}</p>
</header>
<div class="flags"><h2>Spots to check (${flags.length})</h2>${flagList}</div>
<div class="contents">${contents}</div>
${groups.map((g) => g.entries.map((e) => renderEntry(e, all)).join('\n')).join('\n')}
</body>
</html>
`
}
