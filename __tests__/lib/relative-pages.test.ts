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

// The same files are served under /<repo>/ on github.io before the domain
// switch and from the root after it, so nothing may point at the root.
describe('captured pages work under any base path', () => {
  const rootAddress = /\s(?:href|src|action|poster|srcset)=["']\/(?!\/)|url\(\s*["']?\/(?!\/)/

  it.each([...files(PUBLIC_DIR, '.html'), ...files(PUBLIC_DIR, '.css')])('%s', (file) => {
    const text = fs.readFileSync(file, 'utf8').replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/g, '$1')
    expect(rootAddress.exec(text)?.[0]).toBeUndefined()
  })

  it('finds pages to check', () => {
    expect(files(PUBLIC_DIR, '.html').length).toBeGreaterThanOrEqual(2)
  })
})
