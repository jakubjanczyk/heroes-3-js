export function heroPortraitRule({ id, width }, background) {
  const face = `:root [data-hero-portrait="${id}"]`
  const style = `background:${background};background-repeat:no-repeat`
  // Keep the initial visible until the gradient sheet arrives. Crop wide roster buttons around the eyes.
  return `${face}{container-type:size;contain:layout;overflow:clip;color:transparent;text-shadow:none}
    ${face}::before{content:"";position:absolute;pointer-events:none;left:50%;top:40%;translate:-50% -40%;transform-origin:50% 40%;width:${width}px;height:${width}px;scale:tan(atan2(100cqmax,${width}px));${style}}`
}
