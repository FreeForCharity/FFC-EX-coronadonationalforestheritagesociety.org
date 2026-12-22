import fs from 'fs'
import path from 'path'

const PUBLIC_DIR = path.join(process.cwd(), 'public')

function files(dir: string, ext: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return files(full, ext)
    return entry.name.endsWith(ext) ? [full] : []
  })
}

const ADDRESS_ATTRIBUTES = ['href', 'src', 'action', 'poster', 'srcset']
const ROOT_ADDRESS = /^\/(?!\/)/
const ROOT_CSS_URL = /url\(\s*["']?\/(?!\/)[^)]*/g

// The same files are served under /<repo>/ on github.io before the domain
// switch and from the root after it, so nothing may point at the root.
describe('captured pages work under any base path', () => {
  it.each(files(PUBLIC_DIR, '.html'))('%s', (file) => {
    const html = fs.readFileSync(file, 'utf8')
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const found = [...doc.querySelectorAll('*')].flatMap((el) =>
      ADDRESS_ATTRIBUTES.map((name) => el.getAttribute(name) ?? '').filter((value) =>
        value.split(/,\s*/).some((part) => ROOT_ADDRESS.test(part.trim()))
      )
    )
    const css = [...doc.querySelectorAll('style')].map((el) => el.textContent).join('\n')
    const inline = [...doc.querySelectorAll('[style]')].map((el) => el.getAttribute('style'))
    expect([...found, ...(`${css}\n${inline.join('\n')}`.match(ROOT_CSS_URL) ?? [])]).toEqual([])
  })

  it.each(files(PUBLIC_DIR, '.css'))('%s', (file) => {
    expect(fs.readFileSync(file, 'utf8').match(ROOT_CSS_URL) ?? []).toEqual([])
  })

  it('finds pages to check', () => {
    expect(files(PUBLIC_DIR, '.html').length).toBeGreaterThanOrEqual(2)
  })
})
