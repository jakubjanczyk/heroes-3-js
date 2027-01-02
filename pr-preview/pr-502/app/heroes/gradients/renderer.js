export function renderPiece(
  { wasm, decoder },
  piece,
  source,
  { season = -1, land = false, backdrop = false } = {}
) {
  new Uint8Array(wasm.memory.buffer, wasm.input(), source.length).set(source)
  const vertical = Boolean(piece.vertical)
  const renderFn = vertical ? wasm.renderVertical : wasm.render
  const width = piece.drawing?.[0] ?? piece.width
  const height = piece.drawing?.[1] ?? piece.height
  const axisLen = vertical ? width : height
  const crossLen = vertical ? height : width
  const length = renderFn(
    source.length,
    axisLen,
    land,
    season,
    piece.drawing ? crossLen : 0,
    backdrop ? crossLen : 0
  )
  if (!length) throw Error(`Missing gradients for ${piece.id}`)
  return decoder.decode(new Uint8Array(wasm.memory.buffer, wasm.output(), length))
}
