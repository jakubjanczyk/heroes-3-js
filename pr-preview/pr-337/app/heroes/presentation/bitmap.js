// A top-down BITMAPV4HEADER lets Chrome use BGRA rows as a
// transparent CSS background without a canvas or an image encoder.
export function bitmap(width, height, pixels) {
  const header = new DataView(new ArrayBuffer(122))
  header.setUint16(0, 0x4d42, true)
  header.setUint32(2, 122 + pixels.byteLength, true)
  header.setUint32(10, 122, true)
  header.setUint32(14, 108, true)
  header.setUint32(18, width, true)
  header.setInt32(22, -height, true)
  header.setUint16(26, 1, true)
  header.setUint16(28, 32, true)
  header.setUint32(30, 3, true)
  header.setUint32(34, pixels.byteLength, true)
  header.setUint32(54, 0xff0000, true)
  header.setUint32(58, 0xff00, true)
  header.setUint32(62, 0xff, true)
  header.setUint32(66, 0xff000000, true)
  header.setUint32(70, 0x73524742, true)
  return new Blob([header, pixels], { type: 'image/bmp' })
}
