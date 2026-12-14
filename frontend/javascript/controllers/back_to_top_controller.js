import { Controller } from "@hotwired/stimulus"

// A floating "back to top" button. It appears once the page has scrolled
// past `distance` screens, so short pages never show it. Hidden, it is inert
// (out of the tab order and the accessibility tree). Going up scrolls
// smoothly unless reduced motion is on, then moves focus to the content.
export default class extends Controller {
  static values = { distance: { type: Number, default: 1.5 }, visible: Boolean, target: String }

  connect() {
    this.update()
  }

  update() {
    this.visibleValue = window.scrollY > window.innerHeight * this.distanceValue
  }

  visibleValueChanged(visible) {
    this.element.dataset.backToTopState = visible ? "shown" : "hidden"
    this.element.inert = !visible
  }

  up() {
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    window.scrollTo({ top: 0, behavior })
    document.getElementById(this.targetValue)?.focus({ preventScroll: true })
  }

  // Before Turbo caches the page, hide it: a restored snapshot recalculates.
  teardown() {
    this.visibleValue = false
  }
}
