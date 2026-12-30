const DOWNLOAD_START_MS = 60_000

export function downloadFile({ document, fileName, text, type }) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.hidden = true
  document.body.append(link)
  link.click()
  link.remove()
  // Safari still reads the file after the click, and a file freed too early downloads empty.
  setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_START_MS)
}
