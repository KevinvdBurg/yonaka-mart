// Opens the shop. The download starts here too: tools/download.
async function open() {
  try { await (await import('./game/game')).startGame(); document.getElementById('msg')?.remove() }
  catch (e) {
    const m = document.getElementById('msg') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'msg' }))
    m.textContent = 'The shop could not open. Reload the page, or try another browser.'
    m.style.cssText = 'position:fixed;inset:auto 0 12vh 0;margin:auto;width:max-content;max-width:90vw;z-index:999;padding:14px 22px;background:#f6ecd2;color:#1b2440;border-radius:3px' // on paper, over whatever is there
    console.error(e); (window as unknown as { __failed: boolean }).__failed = true
  }
}
void open()
export {}
