/** A middle that scrolls says when it goes on: its edge fades out, and on that edge lies a slip of paper with a brush mark. */
export function moreMark(parent: HTMLElement, body: HTMLElement) {
  const mark = document.createElement('div')
  mark.className = 'moreMark'
  mark.setAttribute('role', 'img')
  mark.setAttribute('aria-label', 'more below')
  mark.innerHTML = '<span><svg viewBox="0 0 48 16" aria-hidden="true"><path d="M4 3Q14 6 24 13Q33 6 44 2"/></svg></span>'
  parent.append(mark)
  const update = () => {
    const below = body.scrollHeight - body.scrollTop - body.clientHeight > 2
    body.classList.toggle('more', below)
    body.classList.toggle('less', body.scrollTop > 2)
    mark.classList.toggle('on', below)
  }
  body.addEventListener('scroll', update)
  new ResizeObserver(update).observe(body) // larger letters or a lower window
  return update
}
