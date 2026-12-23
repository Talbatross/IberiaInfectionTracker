import { defineConfig } from 'vite'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { build } from 'esbuild'

// Writes bga-link.js, the script BGA's bookmark runs: one file with no imports,
// because BGA's page runs it from a blob: URL.
function bgaLinkScript() {
  return {
    name: 'bga-link-script',
    apply: 'build',
    async generateBundle() {
      const result = await build({
        entryPoints: [fileURLToPath(new URL('./src/bga/link.js', import.meta.url))],
        bundle: true,
        format: 'iife',
        minify: true,
        write: false
      })
      this.emitFile({ type: 'asset', fileName: 'bga-link.js', source: result.outputFiles[0].text })
    }
  }
}

// Writes sw.js with the list of built files to cache for offline use.
function serviceWorker() {
  return {
    name: 'service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const built = Object.keys(bundle).filter(name => name !== 'index.html')
      const files = ['./', ...built, ...readdirSync(new URL('./public', import.meta.url))]
      const template = readFileSync(new URL('./src/sw-template.js', import.meta.url), 'utf8')
      const contents = built.map(name => bundle[name].code ?? bundle[name].source)
      const version = createHash('sha256').update([template, ...files, ...contents].join('\n')).digest('hex').slice(0, 12)
      const source = template
        .replace('__VERSION__', version)
        .replace('__FILES__', JSON.stringify(files))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    }
  }
}

export default defineConfig({
  base: '/IberiaInfectionTracker/',
  plugins: [bgaLinkScript(), serviceWorker()],
  test: {}
})
