import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { playStoreUrl } from '@/lib/site'

// Les liens partagés par l'app mobile (affiche d'un trajet, demande d'envoi,
// suivi d'un colis) pointent sur yadony.com, servi par ce site. Le VPS rend
// les pages sous prod.yadony.com : chaque chemin doit être redirigé, sinon le
// lien partagé tombe en 404 (cas vécu pour /demande/* le 2026-09-19).
// pro.yadony.com est réservé au portail professionnel (/pro) : les deux noms
// servent le même VPS, mais les mélanger rend les liens et la documentation
// illisibles.
const rules = readFileSync(resolve(__dirname, '../../../public/_redirects'), 'utf8')
  .split('\n')
  .filter((line) => line.trim() && !line.startsWith('#'))
  .map((line) => line.trim().split(/\s+/))

const ruleFor = (from: string) => rules.find(([source]) => source === from)

describe('public/_redirects', () => {
  it.each([
    ['/annonce/*', 'https://prod.yadony.com/annonce/:splat'],
    ['/demande/*', 'https://prod.yadony.com/demande/:splat'],
    ['/tracking/*', 'https://prod.yadony.com/tracking/:splat'],
    ['/siragbe/*', 'https://prod.yadony.com/siragbe/:splat'],
  ])('redirige %s vers le VPS en 301', (from, to) => {
    expect(ruleFor(from)).toEqual([from, to, '301'])
  })

  it.each([
    ['/i/*', 'https://prod.yadony.com/i/:splat'],
    ['/c/*', 'https://prod.yadony.com/c/:splat'],
  ])('redirige la page à jeton %s vers le VPS en 302', (from, to) => {
    expect(ruleFor(from)).toEqual([from, to, '302'])
  })

  it("garde /c/ hors des liens universels iOS (page publique lisible sans l'app)", () => {
    const aasa = JSON.parse(
      readFileSync(resolve(__dirname, '../../../public/.well-known/apple-app-site-association'), 'utf8'),
    )
    const paths = aasa.applinks.details.flatMap((d: { components: { '/': string }[] }) =>
      d.components.map((c) => c['/']),
    )
    expect(paths.some((p: string) => p.startsWith('/c'))).toBe(false)
  })

  it.each([
    ['/legal/terms', '/cgu'],
    ['/legal/privacy', '/confidentialite'],
    ['/legal/account-deletion', '/suppression-compte'],
  ])('redirige %s vers la page légale du site en 301', (from, to) => {
    expect(ruleFor(from)).toEqual([from, to, '301'])
  })

  it.each([
    ['/pro', 'https://pro.yadony.com'],
    ['/pro/*', 'https://pro.yadony.com/pro/:splat'],
  ])('garde %s sur le portail pro', (from, to) => {
    expect(ruleFor(from)).toEqual([from, to, '301'])
  })

  it('réécrit le lien de parrainage /r/{code} vers la page prérendue', () => {
    expect(ruleFor('/r/:code')).toEqual(['/r/:code', '/parrainage?code=:code', '302'])
  })

  it('préserve la méthode HTTP pour l’API (308)', () => {
    expect(ruleFor('/api/*')).toEqual(['/api/*', 'https://prod.yadony.com/api/:splat', '308'])
  })

  it('mène /android vers la fiche Google Play (302)', () => {
    expect(ruleFor('/android')).toEqual(['/android', playStoreUrl, '302'])
  })

  it('mène /app vers la section de téléchargement de l’accueil (302)', () => {
    expect(ruleFor('/app')).toEqual(['/app', '/#telecharger', '302'])
    // L'ancre doit exister : sans elle, le lien partagé ouvrirait le haut de l'accueil.
    const section = readFileSync(resolve(__dirname, '../../../app/components/sections/DownloadCta.vue'), 'utf8')
    expect(section).toContain('id="telecharger"')
  })

  it('ne laisse plus pro.yadony.com que sur les chemins du portail pro', () => {
    const proRules = rules.filter(([, target]) => target?.includes('//pro.yadony.com'))
    expect(proRules.map(([from]) => from)).toEqual(['/pro', '/pro/*'])
  })
})
