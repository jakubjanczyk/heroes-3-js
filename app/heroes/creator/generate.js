export function generate(recipe) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
    function finish(art) {
      worker.terminate()
      if (art) resolve(art)
      else reject(new Error('Could not generate the griffin. Reload and try again.'))
    }
    worker.onmessage = ({ data }) => finish(data)
    worker.onerror = () => finish(null)
    worker.postMessage(recipe)
  })
}
