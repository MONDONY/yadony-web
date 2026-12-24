import { test, expect } from './fixtures'

// Garde-fou de publication : une fusion sur `main` met la politique en ligne en
// une minute environ, et son article 16 impose un préavis de 30 jours. Ce test
// reste ROUGE tant que la date d'application et les durées de conservation de
// l'achat en ligne ne sont pas écrites à la place des marqueurs. Il est dans la
// dernière étape bloquante de la CI, pour que tout le reste soit vérifié avant.
for (const path of ['/confidentialite', '/en/privacy']) {
  test(`${path} : aucune date ni durée ne reste à fixer`, async ({ page }) => {
    await page.goto(path)
    const text = (await page.locator('main').textContent()) ?? ''
    expect(text.match(/\[[^\]]*(À FIXER|TO BE SET)\]/g) ?? []).toEqual([])
  })
}
