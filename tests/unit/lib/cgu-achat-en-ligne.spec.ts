import { describe, it, expect } from 'vitest'
import { en, fr } from '../helpers/messages'

type Block = { sub?: string; p?: string[]; ul?: string[] }
type Article = { title: string; blocks: Block[] }

function articles(messages: unknown): Article[] {
  return (messages as { legal: { cgu: { articles: Article[] } } }).legal.cgu.articles
}

const blockText = (block: Block) => [block.sub ?? '', ...(block.p ?? []), ...(block.ul ?? [])].join('\n')
const articleText = (messages: unknown, title: RegExp) => {
  const article = articles(messages).find(a => title.test(a.title))
  expect(article, `article ${title} absent`).toBeDefined()
  return article!.blocks.map(blockText).join('\n')
}

const locales = [
  {
    name: 'fr',
    messages: fr,
    sub: 'Achat en ligne livré chez le voyageur',
    cashSub: 'Espèces à la livraison (achat en ligne)',
    deferral: '60 jours de report',
    pickup: 'le garde 30 jours',
    merchantPrice: "Le prix d'un achat en ligne, payé directement au marchand, n'est pas concerné.",
    departureScan: 'La confirmation de réception remplace le scan de départ',
    startsOn: "s'appliquent à partir du ",
  },
  {
    name: 'en',
    messages: en,
    sub: 'Online purchase delivered to the traveller',
    cashSub: 'Cash on delivery (online purchase)',
    deferral: '60 days of postponement',
    pickup: 'keeps it for 30 days',
    merchantPrice: 'This does not apply to the price of an online purchase, which is paid directly to the merchant.',
    departureScan: 'Confirmation of receipt replaces the departure scan',
    startsOn: 'apply from ',
  },
]

describe.each(locales)('CGU, achat en ligne livré chez le voyageur ($name)', (l) => {
  it('porte la rubrique dans les articles 4, 10, 12 et 13', () => {
    for (const n of [4, 10, 12, 13]) {
      expect(articleText(l.messages, new RegExp(`^Article ${n}\\.`))).toContain(l.sub)
    }
  })

  // Durées du back : yadony.shopping.deferral-max-days et stray-pickup-days.
  it('annonce les durées appliquées par le back : 60 jours de report, 30 jours de garde', () => {
    const text = articleText(l.messages, /^Article 4\./)
    expect(text).toContain(l.deferral)
    expect(text).toContain(l.pickup)
  })

  it('décrit les espèces à la livraison sans interdire de payer le marchand', () => {
    const text = articleText(l.messages, /^Article 7\./)
    expect(text).toContain(l.cashSub)
    expect(text).toContain(l.merchantPrice)
  })

  it('fait partir la responsabilité du voyageur de la confirmation de réception', () => {
    expect(articleText(l.messages, /^Article 12\./)).toContain(l.departureScan)
  })

  it("n'écrit la date d'application qu'à un seul endroit, à la fin de l'article 4", () => {
    const rules = articles(l.messages)
      .flatMap(a => a.blocks)
      .find(b => b.sub === l.sub)!
    const last = rules.p!.at(-1)!
    expect(last).toContain(l.startsOn)
    const marker = /À FIXER|TO BE SET/
    const others = articles(l.messages)
      .flatMap(a => a.blocks)
      .flatMap(b => [...(b.p ?? []), ...(b.ul ?? [])])
      .filter(p => p !== last)
    expect(others.filter(p => marker.test(p))).toEqual([])
  })
})
