import { Controller } from "@hotwired/stimulus"

// The sequence page: ↓/↑ and J/K move to the next or previous photo, and the
// address follows the photo on screen (#NN, via replaceState) so a single
// photo can be shared. The window listener comes from data-action, so
// Stimulus removes it on disconnect; the observer is disconnected here.
export default class extends Controller {
  static targets = ["figure"]
  static values = { current: Number }

  connect() {
    this.observer = new IntersectionObserver(this.track.bind(this), { threshold: 0.6 })
    this.figureTargets.forEach((figure) => this.observer.observe(figure))
  }

  disconnect() {
    this.observer?.disconnect()
  }

  navigate(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.target.closest("input, textarea, select, [contenteditable]")) return
    if (document.documentElement.classList.contains("lightbox-open")) return

    const step = { ArrowDown: 1, j: 1, J: 1, ArrowUp: -1, k: -1, K: -1 }[event.key]
    if (!step) return

    const next = this.figureTargets[this.currentValue + step]
    if (!next) return

    event.preventDefault()
    next.scrollIntoView({ block: "start", behavior: this.reducedMotion ? "auto" : "smooth" })
  }

  track(entries) {
    const visible = entries.find((entry) => entry.isIntersecting)
    if (!visible) return

    this.currentValue = this.figureTargets.indexOf(visible.target)
  }

  currentValueChanged(index, previous) {
    // Leave the address alone until the visitor has moved, so the page opens
    // at whatever hash it was given.
    if (previous === undefined) return

    const id = this.figureTargets[index]?.id
    if (id && location.hash !== `#${id}`) history.replaceState(history.state, "", `#${id}`)
  }

  get reducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches
  }
}
