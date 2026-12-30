import { prepareCastle, prepareUnits } from './castle.js'

prepareUnits(document)
const defer = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 150))
defer(() => prepareCastle(document))
