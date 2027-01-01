/** Waits for a quiet moment, so setting things up never gets in the way of scrolling. */
export const quiet = (ms = 80) =>
  new Promise<void>((r) => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: ms }) : setTimeout(r, 30)))

let webgl: boolean | undefined
/** Asked once for the whole page: the first context starts the browser's graphics process, which can take a while. */
export function hasWebGL2() {
  if (webgl === undefined) {
    const gl = document.createElement('canvas').getContext('webgl2')
    webgl = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return webgl
}
