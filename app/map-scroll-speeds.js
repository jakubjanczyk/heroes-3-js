const PIXELS_PER_SECOND = { slow: 400, medium: 800, fast: 1200 }

export const MAP_SCROLL_SPEEDS = Object.keys(PIXELS_PER_SECOND)
export const DEFAULT_MAP_SCROLL_SPEED = 'medium'

export const scrollPixelsPerSecond = (speed) => PIXELS_PER_SECOND[speed]
