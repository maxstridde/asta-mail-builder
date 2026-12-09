// A mail type is nothing but a built-in Draft. To add one (e.g. for a Referat),
// add an entry to PRESETS; it shows up in the "Start from" selector.

export type FooterBlockType = 'text' | 'link' | 'email' | 'phone'

export interface FooterBlock {
  type: FooterBlockType
  text: string
  url: string // only used by 'link'
}

export type SignOffPosition = 'afterIntro' | 'end'

export interface Draft {
  deTitle: string
  enTitle: string
  englishNotice: string
  sympaModeDE: boolean
  sympaModeEN: boolean
  deGreeting1: string
  deGreeting2: string
  deGreetingSimple: string
  enGreeting1: string
  enGreeting2: string
  enGreetingSimple: string
  deIntro: string
  enIntro: string
  tocEnabled: boolean
  deTocTitle: string
  enTocTitle: string
  deToc: string[]
  enToc: string[]
  tocMarkdown: boolean
  deTocMd: string
  enTocMd: string
  deMain: string
  enMain: string
  signOffPosition: SignOffPosition
  deFinalGreeting1: string
  deFinalGreeting2: string
  enFinalGreeting1: string
  enFinalGreeting2: string
  footer: FooterBlock[]
  englishEnabled: boolean
  draftName: string
}

const ASTA_ADDRESS = 'AStA Universität Bonn\nNassestraße 9\n53115 Bonn'
const topics = () => ['Thema 1', 'Thema 2', 'Thema 3']
const enTopics = () => ['Topic 1', 'Topic 2', 'Topic 3']

const newsletter: Draft = {
  deTitle: 'Neuigkeiten vom AStA',
  enTitle: 'News from the AStA',
  englishNotice: 'english version below',
  sympaModeDE: true,
  sympaModeEN: true,
  deGreeting1: 'Hallo [Sympa Name],',
  deGreeting2: 'Hallo!',
  deGreetingSimple: 'Hallo!',
  enGreeting1: 'Hello [Sympa Name],',
  enGreeting2: 'Hello!',
  enGreetingSimple: 'Hello!',
  deIntro:
    'Mehr Infos findest du auch auf unserer Website [asta-bonn.de](https://asta-bonn.de/de) oder auf unserem Instagram-Account [@asta_bonn](https://www.instagram.com/asta_bonn/).',
  enIntro:
    'Find out more on [asta-bonn.de](https://asta-bonn.de/en) or follow our Instagram [@asta_bonn](https://www.instagram.com/asta_bonn/).',
  tocEnabled: true,
  deTocTitle: 'Themen dieser Ausgabe',
  enTocTitle: 'Topics of this issue',
  deToc: topics(),
  enToc: enTopics(),
  tocMarkdown: false,
  deTocMd: '',
  enTocMd: '',
  deMain: '# Thema 1\n\nText zum ersten Thema.\n\n## Unterpunkt\n\nText zum Unterpunkt.',
  enMain: '# Topic 1\n\nText about the first topic.\n\n## Subtopic\n\nText about the subtopic.',
  signOffPosition: 'end',
  deFinalGreeting1: 'Mit besten Grüßen',
  deFinalGreeting2: 'euer AStA-Öffentlichkeitsreferat',
  enFinalGreeting1: 'Best Wishes',
  enFinalGreeting2: 'your AStA-Öffentlichkeitsreferat',
  footer: [
    { type: 'text', text: ASTA_ADDRESS, url: '' },
    { type: 'email', text: 'oeff@asta.uni-bonn.de', url: '' },
    { type: 'link', text: 'Link zu Mailinglisten-Homepage', url: 'https://listen.uni-bonn.de/wws/info/asta-newsletter' },
    { type: 'text', text: 'Zum Abmelden sende eine leere Mail an', url: '' },
    { type: 'email', text: 'asta-newsletter-unsubscribe@listen.uni-bonn.de', url: '' },
  ],
  englishEnabled: true,
  draftName: '',
}

const chair: Draft = {
  ...newsletter,
  sympaModeDE: false,
  sympaModeEN: false,
  deGreetingSimple: 'Liebe Kommiliton*innen,',
  enGreetingSimple: 'Dear fellow students,',
  deIntro: '',
  enIntro: '',
  deMain: '',
  enMain: '',
  deToc: topics(),
  enToc: enTopics(),
  signOffPosition: 'afterIntro',
  deFinalGreeting1: 'Euer AStA-Vorsitz',
  deFinalGreeting2: 'Namen des Vorsitzes',
  enFinalGreeting1: 'Your AStA Chair',
  enFinalGreeting2: 'Names of the chair',
  footer: [
    { type: 'text', text: ASTA_ADDRESS, url: '' },
    { type: 'email', text: 'vorsitz@asta.uni-bonn.de', url: '' },
    { type: 'link', text: 'Link zur AStA-Homepage', url: 'https://asta-bonn.de/de' },
  ],
}

const blank: Draft = {
  deTitle: '',
  enTitle: '',
  englishNotice: '',
  sympaModeDE: false,
  sympaModeEN: false,
  deGreeting1: '',
  deGreeting2: '',
  deGreetingSimple: '',
  enGreeting1: '',
  enGreeting2: '',
  enGreetingSimple: '',
  deIntro: '',
  enIntro: '',
  tocEnabled: false,
  deTocTitle: '',
  enTocTitle: '',
  deToc: [],
  enToc: [],
  tocMarkdown: false,
  deTocMd: '',
  enTocMd: '',
  deMain: '',
  enMain: '',
  signOffPosition: 'end',
  deFinalGreeting1: '',
  deFinalGreeting2: '',
  enFinalGreeting1: '',
  enFinalGreeting2: '',
  footer: [],
  englishEnabled: true,
  draftName: '',
}

export const PRESETS: Record<string, { label: string; draft: Draft }> = {
  newsletter: { label: 'Newsletter (Öffentlichkeitsreferat)', draft: newsletter },
  chair: { label: 'Mail to all students (Vorsitz)', draft: chair },
  blank: { label: 'Blank', draft: blank },
}

// Deep copy so editing the form never mutates a preset.
export function presetDraft(name: string): Draft {
  return structuredClone(PRESETS[name].draft)
}

// Old Drafts (before footer blocks) had fixed footer fields; turn them into
// blocks so nobody loses their footer. Also fills fields missing from older
// or hand-edited Drafts with newsletter defaults.
export function normalizeDraft(raw: Record<string, unknown>): Draft {
  const draft = { ...presetDraft('newsletter'), ...raw } as Draft & Record<string, unknown>
  if (!Array.isArray(raw.footer) && 'footerAddress' in raw) {
    const s = (k: string) => (typeof raw[k] === 'string' ? (raw[k] as string) : '')
    const candidates: FooterBlock[] = [
      { type: 'text', text: s('footerAddress'), url: '' },
      { type: 'link', text: s('footerEmailText'), url: s('footerEmailHref') },
      { type: 'link', text: s('footerMailinglistText'), url: s('footerMailinglistHref') },
      { type: 'text', text: s('footerUnsubscribeText'), url: '' },
      { type: 'link', text: s('footerUnsubscribeLinkText'), url: s('footerUnsubscribeLinkHref') },
    ]
    draft.footer = candidates.filter((b) => b.text.trim())
  }
  for (const key of Object.keys(draft)) {
    if (key.startsWith('footer') && key !== 'footer') delete draft[key]
  }
  // Anything with the wrong type (hand-edited or corrupt JSON) falls back to the default.
  const defaults = presetDraft('newsletter') as unknown as Record<string, unknown>
  const typeOf = (v: unknown) => (Array.isArray(v) ? 'array' : typeof v)
  for (const [key, def] of Object.entries(defaults)) {
    if (typeOf(draft[key]) !== typeOf(def)) draft[key] = def
  }
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  const types: FooterBlockType[] = ['text', 'link', 'email', 'phone']
  draft.footer = (draft.footer as unknown[])
    .filter((b): b is Record<string, unknown> => !!b && typeof b === 'object')
    .map((b) => ({ type: types.includes(b.type as FooterBlockType) ? (b.type as FooterBlockType) : 'text', text: str(b.text), url: str(b.url) }))
  draft.deToc = draft.deToc.map(str)
  draft.enToc = draft.enToc.map(str)
  if (draft.signOffPosition !== 'afterIntro') draft.signOffPosition = 'end'
  return draft
}
