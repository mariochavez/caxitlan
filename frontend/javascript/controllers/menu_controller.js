import { Controller } from "@hotwired/stimulus"

// Phone menu below 768px: opens and closes the nav, keeps aria-expanded in
// step, closes on Escape, on navigation and before Turbo caches the page.
export default class extends Controller {
  static targets = ["button", "panel"]
  static classes = ["closed"]
  static values = { open: Boolean }

  toggle() {
    this.openValue = !this.openValue
  }

  close(event) {
    if (!this.openValue) return
    this.openValue = false
    if (event?.type === "keydown") this.buttonTarget.focus()
  }

  openValueChanged(open) {
    this.buttonTarget.setAttribute("aria-expanded", String(open))
    this.panelTarget.classList.toggle(this.closedClass, !open)
  }
}
