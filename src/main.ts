import EasyMDE from 'easymde'
import { marked } from 'marked'
import 'easymde/dist/easymde.min.css'
// Toolbar icons bundled; EasyMDE would otherwise load them from a CDN (privacy, offline).
import 'font-awesome/css/font-awesome.min.css'
import 'codemirror/addon/edit/closebrackets.js'
import templateHtml from './template.html?raw'
import './style.css'
import {
  PRESETS, presetDraft, normalizeDraft,
  type Draft, type FooterBlock, type FooterBlockType, type SignOffPosition,
} from './presets'

const STORAGE_KEY = 'asta-mail-builder'

// 'image' and 'check-list' are left out on purpose (no image uploads; task
// lists make no sense in a mail). Add a name back to restore it.
const EDITOR_TOOLBAR_OPTIONS = [
  'bold', 'italic', 'strikethrough', 'heading-1', 'heading-2', 'heading-3', '|',
  'quote', 'unordered-list', 'ordered-list', '|',
  'link', '|',
  'preview', 'side-by-side', 'fullscreen', '|',
  'guide',
] as const

const RED = '#85152A'

// ---------------------------------------------------------------------------
// Email assembly (pure: Draft in, HTML string out). See docs/template-notes.md.
// ---------------------------------------------------------------------------

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// Removes every HTML comment except Outlook's <!--[if mso]> conditional block.
function stripComments(html: string): string {
  return html.replace(/<!--(?!\[if)[\s\S]*?-->/g, '')
}

const HEADING_SIZES: Record<number, string> = { 2: '24px', 3: '20px', 4: '18px', 5: '16px', 6: '16px' }

// Editor H1–H5 become H2–H6 so the title stays the only <h1>. H6 is clamped to
// H5 first, so it also ends up as <h6>.
function shiftHeadings(html: string): string {
  return html.replace(/<(\/?)h([1-6])>/g, (_, close: string, n: string) => {
    const level = Math.min(Number(n), 5) + 1
    return close
      ? `</h${level}>`
      : `<h${level} style="font-size:${HEADING_SIZES[level]}; color:${RED}; margin-bottom:5px;">`
  })
}

function postProcess(html: string): string {
  return shiftHeadings(html)
    .replace(/<a /g, `<a style="color:${RED}; text-decoration:none;" `)
    .replace(/<ol>/g, '<ol style="margin-top:0; padding-left:20px;">')
    .replace(/<ul>/g, '<ul style="margin-top:0; padding-left:20px;">')
}

function renderMarkdown(markdown: string): string {
  return postProcess(marked.parse(markdown, { async: false }) as string)
}

function buildGreeting(named: string, fallback: string): string {
  const namedWithTag = escapeHtml(named).replace('[Sympa Name]', '[% user.gecos %]')
  return `<p>[% IF user.gecos -%] ${namedWithTag} [%~ ELSE -%] ${escapeHtml(fallback)}[%~ END -%]</p>`
}

function topicList(items: string[]): string {
  const lis = items.filter((i) => i.trim()).map((i) => `<li>${escapeHtml(i)}</li>`).join('')
  return lis ? `<ol style="margin-top:0; padding-left:20px;">${lis}</ol>` : ''
}

// list: HTML from topicList() or from the Topics Markdown editor.
function buildToc(title: string, list: string): string {
  const titleHtml = title.trim()
    ? `<p style="font-size:18px; font-weight:bold; color:${RED}; margin:5px 0;">${escapeHtml(title)}</p>`
    : ''
  if (!titleHtml && !list) return ''
  return (
    `<table role="presentation" class="content-box" width="100%" cellspacing="0" cellpadding="0" ` +
    `style="margin-top:30px; background-color:#eeeeee; border-left: 5px solid ${RED};">` +
    `<tr><td style="padding:5px 15px 5px 15px; font-size:14px;">${titleHtml}${list}</td></tr></table>`
  )
}

function buildSignOff(line1: string, line2: string): string {
  if (!line1.trim() && !line2.trim()) return ''
  return (
    `<p style="margin-top:30px; margin-bottom:0;">${escapeHtml(line1)}</p>` +
    `<p style="margin-top:0; margin-bottom:0;">${escapeHtml(line2)}</p>`
  )
}

function buildLanguageBlock(d: Draft, lang: 'de' | 'en'): string {
  const de = lang === 'de'
  const title = de ? d.deTitle : d.enTitle
  const sympa = de ? d.sympaModeDE : d.sympaModeEN
  const simpleGreeting = de ? d.deGreetingSimple : d.enGreetingSimple
  const signOff = de
    ? buildSignOff(d.deFinalGreeting1, d.deFinalGreeting2)
    : buildSignOff(d.enFinalGreeting1, d.enFinalGreeting2)

  const parts: string[] = []
  if (title.trim()) parts.push(`<h1 style="color:${RED}; font-size:26px; margin-bottom:10px;">${escapeHtml(title)}</h1>`)
  if (sympa) parts.push(de ? buildGreeting(d.deGreeting1, d.deGreeting2) : buildGreeting(d.enGreeting1, d.enGreeting2))
  else if (simpleGreeting.trim()) parts.push(`<p>${escapeHtml(simpleGreeting)}</p>`)
  parts.push(renderMarkdown(de ? d.deIntro : d.enIntro))
  if (d.signOffPosition === 'afterIntro') parts.push(signOff)
  if (d.tocEnabled) {
    const list = d.tocMarkdown
      ? renderMarkdown(de ? d.deTocMd : d.enTocMd).trim()
      : topicList(de ? d.deToc : d.enToc)
    parts.push(buildToc(de ? d.deTocTitle : d.enTocTitle, list))
  }
  parts.push(renderMarkdown(de ? d.deMain : d.enMain))
  if (d.signOffPosition === 'end') parts.push(signOff)
  return parts.filter(Boolean).join('\n')
}

const DIVIDER =
  `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="${RED}" ` +
  `style="background-color:${RED}; height:10px; margin-top: 20px; margin-bottom: 20px;"><tr><td></td></tr></table>`

function footerLink(href: string, label: string): string {
  return `<a href="${escapeHtml(href)}" class="footer-link" style="color:#cccccc; text-decoration:underline;">${label}</a>`
}

function buildFooterBlock(b: FooterBlock): string {
  const text = b.text.trim()
  const label = escapeHtml(text)
  switch (b.type) {
    case 'link': return b.url.trim() ? footerLink(b.url.trim(), label) : label
    case 'email': return footerLink(`mailto:${text}`, label)
    case 'phone': return footerLink(`tel:${text.replace(/[^\d+]/g, '')}`, label)
    default: return label.replace(/\n/g, '<br>')
  }
}

function buildFooter(blocks: FooterBlock[]): string {
  return blocks
    .filter((b) => b.text.trim())
    .map((b, i) => `<p style="margin:${i ? '10px' : '0'} 0 0 0; color:#cccccc;">${buildFooterBlock(b)}</p>`)
    .join('\n')
}

function assembleHtml(d: Draft): string {
  const parts: string[] = []
  if (d.englishEnabled && d.englishNotice.trim()) {
    parts.push(`<p style="text-align:right; font-size:12px; margin-top:0; margin-bottom:0;"><em>${escapeHtml(d.englishNotice)}</em></p>`)
  }
  parts.push(buildLanguageBlock(d, 'de'))
  if (d.englishEnabled) parts.push(DIVIDER, buildLanguageBlock(d, 'en'))

  // One pass, so a "{{FOOTER}}" typed into the content stays literal;
  // function replacer, so a "$" in user text is not read as a replace pattern.
  const html = templateHtml.replace(/\{\{(CONTENT|FOOTER)\}\}/g, (_, k) =>
    k === 'CONTENT' ? parts.join('\n') : buildFooter(d.footer),
  )
  return stripComments(html)
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

function debounce<Args extends unknown[]>(fn: (...args: Args) => void, ms: number) {
  let timer: number | undefined
  return (...args: Args) => {
    if (timer !== undefined) window.clearTimeout(timer)
    timer = window.setTimeout(() => fn(...args), ms)
  }
}

function $<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id)
  if (!el) throw new Error(`Missing element #${id}`)
  return el as T
}

const deTitleInput = $<HTMLInputElement>('de-title')
const enTitleInput = $<HTMLInputElement>('en-title')
const englishNoticeInput = $<HTMLInputElement>('english-notice')

const deGreeting1Input = $<HTMLInputElement>('de-greeting-1')
const deGreeting2Input = $<HTMLInputElement>('de-greeting-2')
const deGreetingSimpleInput = $<HTMLInputElement>('de-greeting-simple')
const enGreeting1Input = $<HTMLInputElement>('en-greeting-1')
const enGreeting2Input = $<HTMLInputElement>('en-greeting-2')
const enGreetingSimpleInput = $<HTMLInputElement>('en-greeting-simple')
const toggleSympaDEBtn = $<HTMLButtonElement>('toggle-sympa-de')
const toggleSympaENBtn = $<HTMLButtonElement>('toggle-sympa-en')
const sympaFieldsDE = $<HTMLDivElement>('sympa-fields-de')
const simpleFieldsDE = $<HTMLDivElement>('simple-fields-de')
const sympaFieldsEN = $<HTMLDivElement>('sympa-fields-en')
const simpleFieldsEN = $<HTMLDivElement>('simple-fields-en')

const toggleTocBtn = $<HTMLButtonElement>('toggle-toc')
const tocFields = $<HTMLDivElement>('toc-fields')
const deTocTitleInput = $<HTMLInputElement>('de-toc-title')
const enTocTitleInput = $<HTMLInputElement>('en-toc-title')
const toggleTocMarkdownBtn = $<HTMLButtonElement>('toggle-toc-markdown')
const deTocList = $<HTMLDivElement>('de-toc-list')
const enTocList = $<HTMLDivElement>('en-toc-list')

const signOffPositionSelect = $<HTMLSelectElement>('sign-off-position')
const deFinalGreeting1Input = $<HTMLInputElement>('de-final-greeting-1')
const deFinalGreeting2Input = $<HTMLInputElement>('de-final-greeting-2')
const enFinalGreeting1Input = $<HTMLInputElement>('en-final-greeting-1')
const enFinalGreeting2Input = $<HTMLInputElement>('en-final-greeting-2')

const footerList = $<HTMLDivElement>('footer-list')
const footerAddType = $<HTMLSelectElement>('footer-add-type')

const toggleEnglishBtn = $<HTMLButtonElement>('toggle-english')
const presetSelect = $<HTMLSelectElement>('preset')
const draftNameInput = $<HTMLInputElement>('draft-name')
const previewIframe = $<HTMLIFrameElement>('preview')

let deIntroMde: EasyMDE
let enIntroMde: EasyMDE
let deMainMde: EasyMDE
let enMainMde: EasyMDE
let deTocMde: EasyMDE
let enTocMde: EasyMDE
const allEditors = () => [deIntroMde, enIntroMde, deTocMde, enTocMde, deMainMde, enMainMde]

let englishEnabled = true
let sympaModeDE = true
let sympaModeEN = true
let tocEnabled = true
let tocMarkdown = false

// --- Reorderable rows (Topics and Footer blocks share this) ---------------

function smallButton(label: string, title: string, onClick: () => void): HTMLButtonElement {
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.textContent = label
  btn.title = title
  btn.setAttribute('aria-label', title)
  btn.addEventListener('click', () => {
    onClick()
    scheduleUpdate()
  })
  return btn
}

function appendRow(list: HTMLElement, fields: HTMLElement[]): HTMLDivElement {
  const row = document.createElement('div')
  row.className = 'list-row'
  const body = document.createElement('div')
  body.className = 'list-row-body'
  body.append(...fields)
  row.append(
    body,
    smallButton('↑', 'Move up', () => row.previousElementSibling?.before(row)),
    smallButton('↓', 'Move down', () => row.nextElementSibling?.after(row)),
    smallButton('−', 'Remove', () => row.remove()),
  )
  list.appendChild(row)
  return row
}

function textInput(value: string, placeholder = ''): HTMLInputElement {
  const input = document.createElement('input')
  input.type = 'text'
  input.value = value
  input.placeholder = placeholder
  input.addEventListener('input', scheduleUpdate)
  return input
}

function setTocValues(list: HTMLDivElement, values: string[]): void {
  list.innerHTML = ''
  for (const value of values) appendRow(list, [textInput(value)])
}

function getTocValues(list: HTMLDivElement): string[] {
  return Array.from(list.querySelectorAll<HTMLInputElement>('input')).map((i) => i.value)
}

const FOOTER_LABELS: Record<FooterBlockType, string> = {
  text: 'Text', link: 'Link', email: 'Email', phone: 'Phone',
}

function appendFooterRow(block: FooterBlock): void {
  const tag = document.createElement('span')
  tag.className = 'block-type'
  tag.textContent = FOOTER_LABELS[block.type]
  const fields: HTMLElement[] = [tag]
  if (block.type === 'text') {
    const ta = document.createElement('textarea')
    ta.rows = Math.max(1, block.text.split('\n').length)
    ta.value = block.text
    ta.dataset.field = 'text'
    ta.addEventListener('input', scheduleUpdate)
    fields.push(ta)
  } else {
    const placeholder = { link: 'Link text', email: 'name@asta.uni-bonn.de', phone: '+49 228 …' }[block.type]
    const text = textInput(block.text, placeholder)
    text.dataset.field = 'text'
    fields.push(text)
    if (block.type === 'link') {
      const url = textInput(block.url, 'https://…')
      url.dataset.field = 'url'
      fields.push(url)
    }
  }
  appendRow(footerList, fields).dataset.type = block.type
}

function setFooterBlocks(blocks: FooterBlock[]): void {
  footerList.innerHTML = ''
  blocks.forEach(appendFooterRow)
}

function getFooterBlocks(): FooterBlock[] {
  return Array.from(footerList.children as HTMLCollectionOf<HTMLElement>).map((row) => {
    const field = (name: string) =>
      row.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-field="${name}"]`)?.value ?? ''
    return { type: row.dataset.type as FooterBlockType, text: field('text'), url: field('url') }
  })
}

// --- State ------------------------------------------------------------------

function collectState(): Draft {
  return {
    deTitle: deTitleInput.value,
    enTitle: enTitleInput.value,
    englishNotice: englishNoticeInput.value,
    sympaModeDE,
    sympaModeEN,
    deGreeting1: deGreeting1Input.value,
    deGreeting2: deGreeting2Input.value,
    deGreetingSimple: deGreetingSimpleInput.value,
    enGreeting1: enGreeting1Input.value,
    enGreeting2: enGreeting2Input.value,
    enGreetingSimple: enGreetingSimpleInput.value,
    deIntro: deIntroMde.value(),
    enIntro: enIntroMde.value(),
    tocEnabled,
    deTocTitle: deTocTitleInput.value,
    enTocTitle: enTocTitleInput.value,
    deToc: getTocValues(deTocList),
    enToc: getTocValues(enTocList),
    tocMarkdown,
    deTocMd: deTocMde.value(),
    enTocMd: enTocMde.value(),
    deMain: deMainMde.value(),
    enMain: enMainMde.value(),
    signOffPosition: signOffPositionSelect.value as SignOffPosition,
    deFinalGreeting1: deFinalGreeting1Input.value,
    deFinalGreeting2: deFinalGreeting2Input.value,
    enFinalGreeting1: enFinalGreeting1Input.value,
    enFinalGreeting2: enFinalGreeting2Input.value,
    footer: getFooterBlocks(),
    englishEnabled,
    draftName: draftNameInput.value,
  }
}

function setToggle(btn: HTMLButtonElement, label: string, on: boolean): void {
  btn.textContent = `${label}: ${on ? 'On' : 'Off'}`
  btn.classList.toggle('off', !on)
}

function setEnglishVisibility(enabled: boolean): void {
  document.querySelectorAll<HTMLElement>('.english-only').forEach((el) => {
    el.style.display = enabled ? '' : 'none'
  })
  setToggle(toggleEnglishBtn, 'English', enabled)
}

function setSympaVisibility(lang: 'de' | 'en', enabled: boolean): void {
  const [sympaFields, simpleFields, btn] =
    lang === 'de'
      ? [sympaFieldsDE, simpleFieldsDE, toggleSympaDEBtn]
      : [sympaFieldsEN, simpleFieldsEN, toggleSympaENBtn]
  sympaFields.hidden = !enabled
  simpleFields.hidden = enabled
  setToggle(btn, 'Sympa', enabled)
}

function setTocVisibility(enabled: boolean): void {
  tocFields.hidden = !enabled
  setToggle(toggleTocBtn, 'Table of contents', enabled)
}

function setTocMarkdownVisibility(on: boolean): void {
  document.querySelectorAll<HTMLElement>('.toc-topic-fields').forEach((el) => (el.hidden = on))
  document.querySelectorAll<HTMLElement>('.toc-topic-md').forEach((el) => (el.hidden = !on))
  setToggle(toggleTocMarkdownBtn, 'Topics as Markdown', on)
  // CodeMirror cannot measure itself while hidden.
  if (on) for (const mde of [deTocMde, enTocMde]) mde.codemirror.refresh()
}

function applyState(d: Draft): void {
  draftNameInput.value = d.draftName
  deTitleInput.value = d.deTitle
  enTitleInput.value = d.enTitle
  englishNoticeInput.value = d.englishNotice

  deGreeting1Input.value = d.deGreeting1
  deGreeting2Input.value = d.deGreeting2
  deGreetingSimpleInput.value = d.deGreetingSimple
  enGreeting1Input.value = d.enGreeting1
  enGreeting2Input.value = d.enGreeting2
  enGreetingSimpleInput.value = d.enGreetingSimple
  sympaModeDE = d.sympaModeDE
  sympaModeEN = d.sympaModeEN
  setSympaVisibility('de', sympaModeDE)
  setSympaVisibility('en', sympaModeEN)

  deIntroMde.value(d.deIntro)
  enIntroMde.value(d.enIntro)
  deMainMde.value(d.deMain)
  enMainMde.value(d.enMain)

  tocEnabled = d.tocEnabled
  setTocVisibility(tocEnabled)
  deTocTitleInput.value = d.deTocTitle
  enTocTitleInput.value = d.enTocTitle
  setTocValues(deTocList, d.deToc)
  setTocValues(enTocList, d.enToc)
  tocMarkdown = d.tocMarkdown
  deTocMde.value(d.deTocMd)
  enTocMde.value(d.enTocMd)
  setTocMarkdownVisibility(tocMarkdown)

  signOffPositionSelect.value = d.signOffPosition
  deFinalGreeting1Input.value = d.deFinalGreeting1
  deFinalGreeting2Input.value = d.deFinalGreeting2
  enFinalGreeting1Input.value = d.enFinalGreeting1
  enFinalGreeting2Input.value = d.enFinalGreeting2

  setFooterBlocks(d.footer)

  englishEnabled = d.englishEnabled
  setEnglishVisibility(englishEnabled)

  for (const mde of allEditors()) checkHeadings(mde)
}

function loadState(): Draft {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return presetDraft('newsletter')
  try {
    return normalizeDraft(JSON.parse(raw))
  } catch {
    return presetDraft('newsletter')
  }
}

// --- Preview ----------------------------------------------------------------

const MOBILE_QUERY = window.matchMedia('(max-width: 900px)')

// Reassigning srcdoc fires a fresh `load`; keep exactly one handler attached.
let pendingPreviewLoad: (() => void) | null = null

function updatePreview(): void {
  const state = collectState()

  // Reassigning srcdoc resets scroll to 0; capture and restore it.
  let scrollX = 0
  let scrollY = 0
  try {
    scrollX = previewIframe.contentWindow?.scrollX ?? 0
    scrollY = previewIframe.contentWindow?.scrollY ?? 0
  } catch {
    // contentWindow not readable yet (first call).
  }

  if (pendingPreviewLoad) previewIframe.removeEventListener('load', pendingPreviewLoad)

  const onLoad = () => {
    pendingPreviewLoad = null
    // Narrow screens: the preview is in page flow, so size it to its content.
    if (MOBILE_QUERY.matches) {
      const doc = previewIframe.contentWindow?.document
      if (doc) {
        // Collapse first: scrollHeight is max(content, frame), so it never shrinks otherwise.
        previewIframe.style.height = '0px'
        previewIframe.style.height = `${doc.documentElement.scrollHeight}px`
      }
    } else {
      previewIframe.style.height = ''
    }
    previewIframe.contentWindow?.scrollTo(scrollX, scrollY)
  }
  pendingPreviewLoad = onLoad
  previewIframe.addEventListener('load', onLoad, { once: true })

  previewIframe.srcdoc = assembleHtml(state)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

const scheduleUpdate = debounce(updatePreview, 200)

// --- Editors ----------------------------------------------------------------

// Pasting a URL over selected text turns it into a Markdown link.
function linkOnPaste(cm: CodeMirror.Editor, e: ClipboardEvent): void {
  const pasted = e.clipboardData?.getData('text/plain').trim() ?? ''
  if (!cm.somethingSelected() || !/^(https?:\/\/|mailto:)\S+$/.test(pasted)) return
  e.preventDefault()
  cm.replaceSelection(`[${cm.getSelection()}](${pasted})`)
}

function initEasyMde(elementId: string): EasyMDE {
  const mde = new EasyMDE({
    element: document.getElementById(elementId) as HTMLTextAreaElement,
    spellChecker: false,
    autoDownloadFontAwesome: false,
    status: false,
    toolbar: [...EDITOR_TOOLBAR_OPTIONS],
  })
  // closebrackets addon is imported above; EasyMDE has no option for it.
  mde.codemirror.setOption('autoCloseBrackets' as keyof CodeMirror.EditorConfiguration, '()[]')
  mde.codemirror.on('paste', linkOnPaste)
  return mde
}

const HEADING_DEBOUNCE_MS = 700
const H6_PATTERN = /^#{6}\s/m
const COPY_EXPORT_BUTTON_IDS = [
  'copy-html-top', 'copy-html-bottom', 'export-html-top', 'export-html-bottom',
  'export-pdf-top', 'export-pdf-bottom',
]

// Editors that contain an H6. Drives the yellow buttons and the confirm dialog.
const editorsWithWarning = new Set<EasyMDE>()
const headingHints = new WeakMap<EasyMDE, HTMLElement>()

function headingHintFor(mde: EasyMDE): HTMLElement {
  let hint = headingHints.get(mde)
  if (hint) return hint
  hint = document.createElement('p')
  hint.className = 'heading-warning-hint'
  hint.textContent = 'H6 (######) is not supported — it will be exported as H5 (#####).'
  hint.hidden = true
  const wrapper = mde.codemirror.getWrapperElement()
  const container = wrapper.closest('.EasyMDEContainer') ?? wrapper
  container.parentElement?.insertBefore(hint, container.nextSibling)
  headingHints.set(mde, hint)
  return hint
}

function checkHeadings(mde: EasyMDE): void {
  const invalid = H6_PATTERN.test(mde.value())
  mde.codemirror.getWrapperElement().classList.toggle('heading-warning', invalid)
  headingHintFor(mde).hidden = !invalid
  if (invalid) editorsWithWarning.add(mde)
  else editorsWithWarning.delete(mde)
  for (const id of COPY_EXPORT_BUTTON_IDS) {
    $<HTMLButtonElement>(id).classList.toggle('has-warning', editorsWithWarning.size > 0)
  }
}

function confirmIfHeadingWarning(): boolean {
  if (editorsWithWarning.size === 0) return true
  return confirm('A text box contains an H6 heading (######). It will be exported as H5.\n\nContinue anyway?')
}

// --- Buttons ------------------------------------------------------------------

function showCopyFeedback(button: HTMLButtonElement): void {
  const original = button.textContent
  button.textContent = 'Copied!'
  button.classList.add('copy-feedback')
  setTimeout(() => {
    button.textContent = original
    button.classList.remove('copy-feedback')
  }, 1500)
}

async function copyHtml(button: HTMLButtonElement): Promise<void> {
  if (!confirmIfHeadingWarning()) return
  await navigator.clipboard.writeText(assembleHtml(collectState()))
  showCopyFeedback(button)
}

// File name from the Draft name, minus characters file systems reject.
function fileBaseName(fallback = 'asta-mail'): string {
  return draftNameInput.value.replace(/[\\/:*?"<>|\x00-\x1f]+/g, '-').trim() || fallback
}

function download(content: string, type: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function exportHtml(): void {
  if (!confirmIfHeadingWarning()) return
  download(assembleHtml(collectState()), 'text/html', `${fileBaseName()}.html`)
}

const PDF_WIDTH_PX = 420 // roughly a phone screen

// Prints the mail at phone width as one long page: render it in a hidden
// iframe, measure its height, then set the @page size to that.
// Chrome does not apply the template's @media (max-width:600px) rules when
// printing, so they are forced here; otherwise print is laid out with the
// desktop padding and runs taller than measured. A 3% + 20px margin covers
// the remaining print-vs-screen differences between browsers.
// ponytail: relies on @page size support (Chrome, Firefox); Safari may still split pages.
function exportPdf(): void {
  if (!confirmIfHeadingWarning()) return
  const frame = document.createElement('iframe')
  frame.style.cssText = `position:fixed; left:-10000px; top:0; width:${PDF_WIDTH_PX}px; height:100px; border:0;`
  frame.addEventListener('load', () => {
    const win = frame.contentWindow
    const doc = frame.contentDocument
    if (!win || !doc) return
    const style = doc.createElement('style')
    style.textContent =
      `table[class="main"] { width: 90% !important; } td[class="content"] { padding: 20px !important; } ` +
      `*, ::before { -webkit-print-color-adjust: exact; print-color-adjust: exact; } ` +
      // A full-page black layer behind the mail, so the safety margin below the
      // footer reads as footer, not as a gap. An element, not the html/body
      // background: Firefox does not print the page background.
      `html, body { background: transparent !important; } ` +
      `body::before { content: ""; position: fixed; inset: 0; background: #111111; z-index: -1; }`
    doc.head.appendChild(style)
    doc.title = fileBaseName() // browsers name the PDF after the printed page's title
    const height = Math.ceil(doc.documentElement.scrollHeight * 1.03) + 20
    style.textContent += ` @page { size: ${PDF_WIDTH_PX}px ${height}px; margin: 0; }`
    win.addEventListener('afterprint', () => frame.remove())
    win.focus()
    win.print()
  }, { once: true })
  frame.srcdoc = assembleHtml(collectState())
  document.body.appendChild(frame)
}

const draftFeedback = $<HTMLParagraphElement>('draft-feedback')
let draftFeedbackTimer: number | undefined

function showDraftFeedback(message: string, isError = false): void {
  draftFeedback.textContent = message
  draftFeedback.classList.toggle('error', isError)
  draftFeedback.hidden = false
  if (draftFeedbackTimer !== undefined) window.clearTimeout(draftFeedbackTimer)
  draftFeedbackTimer = window.setTimeout(() => {
    draftFeedback.hidden = true
  }, 3000)
}

function exportDraft(): void {
  download(JSON.stringify(collectState(), null, 2), 'application/json', `${fileBaseName('asta-mail-draft')}.json`)
}

async function importDraft(file: File): Promise<void> {
  try {
    applyState(normalizeDraft(JSON.parse(await file.text())))
    updatePreview()
    showDraftFeedback('Draft imported.')
  } catch {
    showDraftFeedback('Could not import draft — not a valid draft file.', true)
  }
}

function renderSiteFooterNote(): void {
  const note = $<HTMLParagraphElement>('site-footer-note')
  const email = `<a href="mailto:${__APP_CONTACT_EMAIL__}">${__APP_CONTACT_EMAIL__}</a>`
  const repo = `<a href="${__APP_REPO_URL__}" target="_blank" rel="noopener">${__APP_REPO_URL__.replace('https://', '')}</a>`
  note.innerHTML =
    `Built in ${__APP_CREATED__} by ${__APP_AUTHOR__} for the AStA Uni Bonn. ` +
    `All rights reserved: the AStA logo and corporate design belong to the AStA Uni Bonn. ` +
    `Use only with permission of the AStA. ` +
    `Source: ${repo}. Questions or feedback? Reach out at ${email}.`
}

function resetAll(): void {
  if (!confirm('Reset all fields and clear saved data?')) return
  localStorage.removeItem(STORAGE_KEY)
  applyState(presetDraft('newsletter'))
  updatePreview()
}

function loadPreset(): void {
  const name = presetSelect.value
  presetSelect.value = ''
  if (!name) return
  const ok = confirm(
    `Replace all fields with the "${PRESETS[name].label}" mail type?\n\n` +
      'Your current text will be lost — use Export Draft first if you want to keep it.'
  )
  if (!ok) return
  applyState(presetDraft(name))
  updatePreview()
}

function init(): void {
  deIntroMde = initEasyMde('de-intro')
  enIntroMde = initEasyMde('en-intro')
  deMainMde = initEasyMde('de-main')
  enMainMde = initEasyMde('en-main')
  deTocMde = initEasyMde('de-toc-md')
  enTocMde = initEasyMde('en-toc-md')

  for (const mde of allEditors()) {
    const scheduleHeadingCheck = debounce(() => checkHeadings(mde), HEADING_DEBOUNCE_MS)
    mde.codemirror.on('change', () => {
      scheduleUpdate()
      scheduleHeadingCheck()
    })
  }

  const plainInputs = [
    deTitleInput, enTitleInput, englishNoticeInput,
    deGreeting1Input, deGreeting2Input, deGreetingSimpleInput,
    enGreeting1Input, enGreeting2Input, enGreetingSimpleInput,
    deTocTitleInput, enTocTitleInput, draftNameInput,
    deFinalGreeting1Input, deFinalGreeting2Input, enFinalGreeting1Input, enFinalGreeting2Input,
  ]
  for (const input of plainInputs) input.addEventListener('input', scheduleUpdate)
  signOffPositionSelect.addEventListener('change', scheduleUpdate)

  $<HTMLButtonElement>('de-toc-add').addEventListener('click', () => {
    appendRow(deTocList, [textInput('')]).querySelector('input')?.focus()
    scheduleUpdate()
  })
  $<HTMLButtonElement>('en-toc-add').addEventListener('click', () => {
    appendRow(enTocList, [textInput('')]).querySelector('input')?.focus()
    scheduleUpdate()
  })
  $<HTMLButtonElement>('footer-add').addEventListener('click', () => {
    appendFooterRow({ type: footerAddType.value as FooterBlockType, text: '', url: '' })
    footerList.lastElementChild?.querySelector<HTMLElement>('[data-field="text"]')?.focus()
    scheduleUpdate()
  })

  toggleEnglishBtn.addEventListener('click', () => {
    englishEnabled = !englishEnabled
    setEnglishVisibility(englishEnabled)
    scheduleUpdate()
  })
  toggleTocBtn.addEventListener('click', () => {
    tocEnabled = !tocEnabled
    setTocVisibility(tocEnabled)
    scheduleUpdate()
  })
  toggleTocMarkdownBtn.addEventListener('click', () => {
    tocMarkdown = !tocMarkdown
    // First switch: start the Markdown from the topic fields.
    const fill = (mde: EasyMDE, list: HTMLDivElement) => {
      if (tocMarkdown && !mde.value().trim()) {
        mde.value(getTocValues(list).filter((t) => t.trim()).map((t, i) => `${i + 1}. ${t}`).join('\n'))
      }
    }
    fill(deTocMde, deTocList)
    fill(enTocMde, enTocList)
    setTocMarkdownVisibility(tocMarkdown)
    scheduleUpdate()
  })
  toggleSympaDEBtn.addEventListener('click', () => {
    sympaModeDE = !sympaModeDE
    setSympaVisibility('de', sympaModeDE)
    scheduleUpdate()
  })
  toggleSympaENBtn.addEventListener('click', () => {
    sympaModeEN = !sympaModeEN
    setSympaVisibility('en', sympaModeEN)
    scheduleUpdate()
  })

  for (const where of ['top', 'bottom']) {
    $<HTMLButtonElement>(`copy-html-${where}`).addEventListener('click', (e) =>
      copyHtml(e.currentTarget as HTMLButtonElement)
    )
    $<HTMLButtonElement>(`export-html-${where}`).addEventListener('click', exportHtml)
    $<HTMLButtonElement>(`export-pdf-${where}`).addEventListener('click', exportPdf)
  }
  $<HTMLButtonElement>('reset-all-top').addEventListener('click', resetAll)
  $<HTMLButtonElement>('reset-all').addEventListener('click', resetAll)

  for (const [name, { label }] of Object.entries(PRESETS)) presetSelect.add(new Option(label, name))
  presetSelect.addEventListener('change', loadPreset)

  const importDraftFile = $<HTMLInputElement>('import-draft-file')
  $<HTMLButtonElement>('export-draft').addEventListener('click', exportDraft)
  $<HTMLButtonElement>('import-draft').addEventListener('click', () => importDraftFile.click())
  importDraftFile.addEventListener('change', () => {
    const file = importDraftFile.files?.[0]
    if (file) importDraft(file)
    importDraftFile.value = '' // allow re-importing the same file name
  })

  MOBILE_QUERY.addEventListener('change', updatePreview)

  // First visit: show the sending instructions open.
  if (!localStorage.getItem(STORAGE_KEY)) $<HTMLDetailsElement>('send-instructions').open = true

  renderSiteFooterNote()
  applyState(loadState())
  updatePreview()
}

init()
