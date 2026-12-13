import { Controller } from "@hotwired/stimulus"

// Fades a photo in over its color box once it has loaded, so large files
// don't pop in. Images already loaded on connect show at once. The CSS keys
// off data-image-fade-state-value, so without JS nothing is hidden.
export default class extends Controller {
  static values = { state: String }

  connect() {
    this.stateValue = this.element.complete && this.element.naturalWidth > 0 ? "loaded" : "loading"
  }

  show() {
    this.stateValue = "loaded"
  }
}
