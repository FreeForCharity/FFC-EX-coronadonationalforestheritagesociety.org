import { test, expect } from '@playwright/test'

const PAGES = ['/', '/donate-or-volunteer/']

for (const path of PAGES) {
  test.describe(`on ${path}`, () => {
    test('contact form checks its fields, then hands over to the email app', async ({ page }) => {
      await page.goto(path)
      const form = page.locator('#forminator-module-107')
      const send = form.getByRole('button', { name: 'Continue in my email app' })
      await expect(form).toBeVisible()
      await send.click()
      await expect(form.getByText('Please choose who you want to reach.')).toBeVisible()
      await expect(form.getByText('Please input your name.')).toBeVisible()
      await expect(form.getByText('Please input a valid email.')).toBeVisible()

      await form.getByLabel('Who do you want to reach?').selectOption('society')
      await form.getByLabel(/Your Name/).fill('Test Person')
      await form.getByLabel(/Email Address/).fill('not-an-address')
      await form.getByLabel('Message', { exact: true }).fill('Hello')
      await expect(form.getByText('This is not a valid email.')).toBeVisible()
      await expect(form.getByText('5 / 1000')).toBeVisible()

      await form.getByLabel(/Email Address/).fill('test@example.org')
      await send.click()
      await expect(form.locator('.forminator-error-message')).toHaveCount(0)
      await expect(form.getByRole('status')).toContainText('Your email app should open')
      await expect(form.getByRole('button', { name: 'Copy the message' })).toBeVisible()
    })

    test('contact form points to the answer for the chapter and topic chosen', async ({ page }) => {
      await page.goto(path)
      const form = page.locator('#forminator-module-107')
      await form.getByLabel('Who do you want to reach?').selectOption('browncanyon')
      await form.getByLabel('What is it about?').selectOption('donate')
      await expect(
        form.getByRole('link', { name: 'Donate to Brown Canyon Ranch' })
      ).toHaveAttribute('href', 'https://browncanyonranch.org/donate/')
      await form.getByLabel('Who do you want to reach?').selectOption('kentucky')
      await expect(form.getByRole('link', { name: 'Donate to Kentucky Camp' })).toBeVisible()
      await expect(form.getByRole('link', { name: /Kentucky Camp.s contacts/ })).toBeVisible()
      await expect(form.getByLabel(/Your Name/)).toBeHidden()
    })

    test('footer has the contact details', async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('link', { name: 'info@browncanyonranch.org' })).toBeVisible()
      await expect(page.locator('.et_pb_blurb_3').getByText('P.O. Box 996')).toBeVisible()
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
  await box.fill('donations, memberships')
  await box.press('Enter')
  await expect(page).toHaveURL(/\/donate-or-volunteer\/\?find=/)
  await expect
    .poll(() => page.evaluate(() => String(window.getSelection())))
    .toBe('donations, memberships')
})

test('donate page shows how to give, join and volunteer at each chapter', async ({ page }) => {
  await page.goto('/donate-or-volunteer/')
  const ways = page.locator('#ways-to-give')
  const kentucky = 'https://www.kentuckycamp.org/duesanddonation/duesanddonation.html'
  for (const [name, href] of [
    ['Donate to Kentucky Camp', kentucky],
    ['Join Kentucky Camp', kentucky],
    ['Donate to Brown Canyon Ranch', 'https://browncanyonranch.org/donate/'],
    ['Join Brown Canyon Ranch', 'https://browncanyonranch.org/join/'],
  ]) {
    await expect(ways.getByRole('link', { name })).toHaveAttribute('href', href)
  }
  await ways.getByRole('link', { name: 'Ask about volunteering' }).click()
  const form = page.locator('#forminator-module-107')
  await expect(form.getByLabel('Who do you want to reach?')).toHaveValue('browncanyon')
  await expect(form.getByLabel('What is it about?')).toHaveValue('volunteer')
})

for (const path of ['/privacy-policy/', '/terms-of-service/']) {
  test(`${path} names the same mailbox as the contact form`, async ({ page }) => {
    await page.goto(path)
    await expect(
      page.locator('#ffc-policy-content').getByRole('link', { name: 'info@browncanyonranch.org' })
    ).toHaveAttribute('href', 'mailto:info@browncanyonranch.org')
  })
}

for (const path of [
  '/',
  '/donate-or-volunteer/',
  '/privacy-policy/',
  '/terms-of-service/',
  '/no-such/',
]) {
  test(`footer on ${path} links to Free For Charity and Manage this site`, async ({ page }) => {
    await page.goto(path)
    const footer = page.locator('#ffc-standard-footer')
    await expect(footer.getByRole('link', { name: 'Free For Charity' })).toHaveAttribute(
      'href',
      'https://freeforcharity.org/'
    )
    await expect(footer.getByRole('link', { name: 'Manage this site' })).toHaveAttribute(
      'href',
      /github\.com\/FreeForCharity\/FFC-EX-coronadonationalforestheritagesociety\.org#manage-this-site/
    )
  })
}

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
