import { test, expect } from '@playwright/test'

const PAGES = ['/', '/donate-or-volunteer/']

for (const path of PAGES) {
  test.describe(`on ${path}`, () => {
    test('contact form checks its fields, then hands over to the email app', async ({ page }) => {
      await page.goto(path)
      const form = page.locator('#forminator-module-107')
      await expect(form).toBeVisible()
      await form.getByRole('button', { name: 'Send Message' }).click()
      await expect(form.getByRole('status')).toHaveText('Please fill in your name.')

      await form.getByLabel(/First Name/).fill('Test Person')
      await form.getByLabel(/Email Address/).fill('not-an-address')
      await form.getByRole('button', { name: 'Send Message' }).click()
      await expect(form.getByRole('status')).toHaveText('Please check the email address.')

      await form.getByLabel(/Email Address/).fill('test@example.org')
      await form.getByLabel('Message', { exact: true }).fill('Hello')
      await expect(form.getByText('5 / 180')).toBeVisible()
      await form.getByRole('button', { name: 'Send Message' }).click()
      await expect(form.getByRole('status')).toContainText('Your email app should open')
    })

    test('footer quick links reach the pages they name', async ({ page }) => {
      await page.goto(path)
      await page.locator('.et_clickable', { hasText: 'Donate or Volunteer' }).last().click()
      await expect(page).toHaveURL(/\/donate-or-volunteer\/$/)
      await page.goto(path)
      await page.locator('.et_clickable', { hasText: 'Contact Us' }).last().click()
      await expect(page).toHaveURL(/\/#get-in-touch$/)
    })

    test('fits a phone screen and its menu opens', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(path)
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      )
      expect(overflow).toBeLessThanOrEqual(1)
      await page.locator('.mobile_menu_bar').first().click()
      await expect(page.locator('.et_mobile_menu a').first()).toBeVisible()
    })
  })
}

test('old WordPress address of the donate page still arrives', async ({ page }) => {
  await page.goto('/?page_id=149')
  await expect(page).toHaveURL(/\/donate-or-volunteer\/$/)
})

test('header search opens the page that has the words', async ({ page }) => {
  page.setDefaultTimeout(8000)
  await page.goto('/')
  // Divi draws the icon with ::before on an empty span, which Playwright calls invisible.
  await page.locator('#et_search_icon').dispatchEvent('click')
  const box = page.locator('form.et-search-form input[name="s"]')
  await box.fill('memberships, and volunteering')
  await box.press('Enter')
  await expect(page).toHaveURL(/\/donate-or-volunteer\/\?find=/)
  await expect
    .poll(() => page.evaluate(() => String(window.getSelection())))
    .toBe('memberships, and volunteering')
})

test('Support Kentucky Camp links to the page Kentucky Camp uses now', async ({ page }) => {
  await page.goto('/donate-or-volunteer/')
  await expect(page.getByRole('link', { name: 'Support Kentucky Camp' })).toHaveAttribute(
    'href',
    'https://www.kentuckycamp.org/duesanddonation/duesanddonation.html'
  )
})

test('a missing address shows the not-found page in the site design', async ({ page }) => {
  const response = await page.goto('/no-such/page/')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: /find that page/ })).toBeVisible()
  await expect(page.locator('#main-header')).toBeVisible()
  const logo = page.locator('#logo')
  await expect(logo).toBeVisible()
  expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await page.getByRole('link', { name: 'Back to home' }).click()
  await expect(page).toHaveURL(/:\d+\/$/)
})
