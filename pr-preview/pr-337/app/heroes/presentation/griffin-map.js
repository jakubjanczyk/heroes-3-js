import { griffinVariants } from './griffin-variant.js'
import { pixelStrip, stripBackground } from './pixel-strip.js'

const palette = {
  0: '280603',
  1: '150e1c',
  2: '411005',
  3: '211d30',
  4: '541805',
  5: '3b2122',
  6: '682007',
  7: '303048',
  8: '5d311d',
  9: '7b2b08',
  a: '8e330c',
  b: '3c3e5a',
  c: '77421c',
  d: '9e3d0d',
  e: '754c32',
  f: '905520',
  g: 'af4711',
  h: '4b506f',
  k: 'a75e16',
  l: '966139',
  m: 'cf5818',
  n: 'c66416',
  o: 'd36c01',
  p: 'b0662d',
  q: '886657',
  s: 'df7d04',
  t: 'a3754b',
  u: 'db721d',
  v: 'be8343',
  w: 'f19304',
  x: 'ed7f1c',
  y: 'eb8923',
  z: 'bd885b',
  A: 'da8d3b',
  B: 'b38768',
  D: 'fa9425',
  E: 'd09461',
  F: 'ee9e39',
  G: 'fca72f',
  H: 'eaac50',
  I: 'd4a076',
  J: 'feb843',
  K: 'e8ad79',
  L: 'd5b191',
  M: 'ffcd5d',
  N: 'f4bb84',
  O: 'e5c2a0',
  Q: 'f8cb9e',
  R: 'fbdab2',
  S: 'ffebc7',
  T: 'fffce1',
  '-': '1d122855',
  '+': '0e0a1c8b'
}

const shoulders = `
    37b71m4A    4111371
     3bh34amu        3
      17b316dG
       137b149x
        1377316
          13331`

const resting = `


 3  g                    3
 7h 6Fz                z73 3
b3bh1dJH             oM67bh3
3hb334u6GA         zG667hh3
 37hb1gmaHF       Fd693773
 3b7334md6GF     Edaa37bh31
  3hbb39ad9M    ug9a317731
  1337b16g6F    a96437hb1
    bh736d4k    64231331`

const lifting = `

  3  g                  3
  7h 6Fz              z73 3
 b3bh1dJH            oM67bh
 3hb334u6G         zG667hh3
  37hb1gmaH       Fd693773
  3b7334md6G     Edaa37bh3
  13hbb39adM    ug9a317731
   1337b16gF    a96437hb1
    bh736d4k    64231331
    37b76g4k    64231731`

const raised = `
   3  g                3
   7h 6Fz             z73 3
  b3bh1dJH          oM67bh3
  3hb334u6G        zG667hh
   37hb1gmaH      Fd693773
  13b7334mdG     Edaa37bh3
   13hbb39aM    ug9a31773
    137b16gF    a96437hb1
    bh736d4k    64231331
    37b76g4k    64231731
    37bh1m4k    64131731`

const body = `
               O  E
               IRLTRz
              qOTSTSSl
               zSL1x1HGe
              LRIQO4gwJA
            4g9QRLOt52 D
  6g6       gFIRNQSKB  1
 adma2     16dQITNQRSt
4gc49k    73149RzRSLIE
62  Dn  zH73126uGNOSOt
 0 Fy  AGMDx243gxD6zQ8
  6J  AGJFAumk6mamgzI2
  fD  mgDGJxnGuGnd9ve
  cdpy6xGDg9kHNfEg5kKGl
   696gGJna64vlgQe24mGJ
     yFDga6g2 QNQE   nFw
    FJxa dn4  4lgf  421J4
   DYg   ng   1cGn   1f1
   Fg   4un     DG    1
  4JFk  2nGMk   kJGa
 -6MHGa--6GHAa-yJFGJG2-
+++4544+++4444+12a14141++
   --------------------`

// The Studio shader uses the original cool wing and pale crest colours as masks.
const castlePalette = {
  ...palette,
  1: '171115',
  4: '2f1e15',
  6: '432a1c',
  9: '54331e',
  a: '674121',
  d: '75512c',
  g: '86602f',
  m: '915e2e',
  n: '966939',
  u: 'a47b42',
  x: 'ad8145',
  y: 'b98e55',
  D: 'c89a5c',
  F: 'c99a51',
  G: 'daac59',
  J: 'e0b461',
  M: 'ebc576',
  3: '371d0f',
  7: '5c3117',
  b: '68432e',
  h: '8f5e38',
  I: 'bf7226',
  K: 'da8b2e',
  L: 'ba782b',
  N: 'e79833',
  O: 'e59229',
  Q: 'f5b037',
  R: 'ffd04d',
  S: 'ffe47c',
  T: 'fff2b0'
}

export function mapStrips(strip = pixelStrip, colors = palette) {
  const poses = [resting, lifting, raised].map((frame) => (frame + shoulders).slice(1))
  return { wings: strip(colors, 28, ...poses), body: strip(colors, 28, body.slice(1)) }
}

export function installGriffinStyle(document) {
  if (!document?.head || document.getElementById('griffin-map-art')) return
  const style = document.createElement('style')
  style.id = 'griffin-map-art'
  const selector = '.entity[data-sprite="griffin"][data-nearby]'
  const { wings, body } = griffinVariants.get(document)?.art ?? mapStrips(pixelStrip, castlePalette)
  style.textContent = `
    ${selector}::before { background: ${stripBackground(document, wings)} }
    ${selector}::after { background: ${stripBackground(document, body)} }`
  document.head.append(style)
}
