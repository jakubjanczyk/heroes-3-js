// One horizontal gradient per scanline keeps the number of layers independent of the frame count.
export function pixelStrip(palette, width, ...frames) {
  return coloredStrip((key) => palette[key], width, frames)
}

export function coloredStrip(colorAt, width, frames) {
  const strips = frames.map((frame) => frame.split('\n'))
  const rows = Array.from({ length: Math.max(...strips.map((strip) => strip.length)) }, (_, y) =>
    strips.flatMap((strip) =>
      Array.from({ length: width }, (_, x) => {
        const color = colorAt(strip[y]?.[x], x, y)
        return color ? `#${color}` : 'transparent'
      })
    )
  )
  return rows
    .flatMap((row, y) => {
      const stops = []
      let start = 0
      for (let x = 1; x <= row.length; x++) {
        if (row[x] === row[start]) continue
        stops.push(`${row[start]} ${start}px ${x}px`)
        start = x
      }
      return stops.length === 1 && row[0] === 'transparent'
        ? []
        : [`linear-gradient(to right,${stops.join(',')}) 0 ${y}px/${row.length}px 1px no-repeat`]
    })
    .join(',')
}
