import { Controller } from "@hotwired/stimulus"

// Fades a photo in over its color box once it has loaded, so large files
// don't pop in. A photo is only hidden if it is still loading after a short
// grace period: images coming from the browser cache (revisiting a page with
// Turbo) finish within it and show at once instead of fading in again. The
// CSS keys off data-image-fade-state-value, so without JS nothing is hidden.
export default class extends Controller {
  static values = { state: String, grace: { type: Number, default: 120 } }

  connect() {
    if (this.loaded) {
      this.stateValue = "loaded"
      return
    }
    this.timer = setTimeout(() => {
      if (!this.loaded) this.stateValue = "loading"
    }, this.graceValue)
  }

  disconnect() {
    clearTimeout(this.timer)
  }

  show() {
    clearTimeout(this.timer)
    this.stateValue = "loaded"
  }

  get loaded() {
    return this.element.complete && this.element.naturalWidth > 0
  }
}
