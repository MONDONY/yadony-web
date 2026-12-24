import { describe, it, expect } from 'vitest'
import { en, fr } from '../helpers/messages'

type Block = { sub?: string; p?: string[]; ul?: string[] }
type Article = { title: string; blocks: Block[] }

function articles(messages: unknown): Article[] {
  return (messages as { legal: { confidentialite: { articles: Article[] } } }).legal.confidentialite.articles
}

const lines = (block: Block) => [...(block.sub ? [block.sub] : []), ...(block.p ?? []), ...(block.ul ?? [])]
const articleLines = (messages: unknown, n: number) => {
  const article = articles(messages).find(a => a.title.startsWith(`${n}. `))
  expect(article, `article ${n} absent`).toBeDefined()
  return article!.blocks.flatMap(lines)
}

const locales = [
  {
    name: 'fr',
    messages: fr,
    service: /achat en ligne/i,
    sub: "L'achat en ligne livré chez le voyageur",
    period: '[DURÉE À FIXER]',
    date: "[DATE D'ENTRÉE EN VIGUEUR À FIXER]",
    stray: 'au moins 30 jours après ce signalement',
    erased: '30 jours après la suppression définitive',
    link: /toute personne qui a le lien/,
    list: '7 jours après sa dernière modification',
  },
  {
    name: 'en',
    messages: en,
    service: /online purchase/i,
    sub: 'Online purchase delivered to the traveller',
    period: '[RETENTION PERIOD TO BE SET]',
    date: '[EFFECTIVE DATE TO BE SET]',
    stray: 'at least 30 days after that report',
    erased: '30 days after final deletion',
    link: /anyone who has the link/,
    list: '7 days after its last change',
  },
]

describe.each(locales)('Confidentialité, achat en ligne livré chez le voyageur ($name)', (l) => {
  it('en parle dans les articles 2, 4, 5, 6, 7, 9 et 15', () => {
    for (const n of [2, 4, 5, 6, 7, 9, 15]) {
      expect(articleLines(l.messages, n).some(x => l.service.test(x)), `article ${n}`).toBe(true)
    }
    expect(articleLines(l.messages, 4)).toContain(l.sub)
  })

  it('dit que la page de suivi, avec photo et montant en espèces, est ouverte à qui a le lien', () => {
    for (const n of [4, 7]) {
      expect(articleLines(l.messages, n).some(x => l.link.test(x)), `article ${n}`).toBe(true)
    }
  })

  // Back : yadony.shopping.stray-pickup-days (30). App : ShoppingSelectionVault.maxAge (7 jours).
  it('annonce les durées écrites dans le code', () => {
    expect(articleLines(l.messages, 9).join('\n')).toContain(l.stray)
    expect(articleLines(l.messages, 15).join('\n')).toContain(l.erased)
    expect(articleLines(l.messages, 4).join('\n')).toContain(l.list)
  })

  // Tant que le propriétaire n'a pas tranché, une durée est un marqueur, jamais un chiffre
  // inventé. Une fois les marqueurs remplacés, ce test se retire avec eux.
  it('laisse trois durées à fixer à l’article 9 et une seule date, à la fin de la rubrique', () => {
    expect(articleLines(l.messages, 9).filter(x => x.includes(l.period))).toHaveLength(3)
    const all = articles(l.messages).flatMap(a => a.blocks.flatMap(lines))
    expect(all.filter(x => x.includes(l.period))).toHaveLength(3)
    expect(all.filter(x => x.includes(l.date))).toHaveLength(1)
    expect(articleLines(l.messages, 4).some(x => x.endsWith(`${l.date}.`))).toBe(true)
  })
})
