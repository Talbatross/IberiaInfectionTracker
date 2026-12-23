import { defineConfig } from 'vite'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'

// Writes sw.js with the list of built files to cache for offline use.
function serviceWorker() {
  return {
    name: 'service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const built = Object.keys(bundle).filter(name => name !== 'index.html')
      const files = ['./', ...built, ...readdirSync(new URL('./public', import.meta.url))]
      const template = readFileSync(new URL('./src/sw-template.js', import.meta.url), 'utf8')
      const version = createHash('sha256').update(template + files.join('\n')).digest('hex').slice(0, 12)
      const source = template
        .replace('__VERSION__', version)
        .replace('__FILES__', JSON.stringify(files))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    }
  }
}

export default defineConfig({
  base: '/IberiaInfectionTracker/',
  plugins: [serviceWorker()],
  test: {}
})
