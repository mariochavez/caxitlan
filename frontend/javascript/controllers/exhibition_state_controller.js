import { Controller } from "@hotwired/stimulus"

// The site only changes when it is rebuilt. This hides the "en sala" parts
// once the show's last day has passed in the visitor's calendar, so the page
// is right the day after closing even before the next build.
export default class extends Controller {
  static targets = ["open", "closed"]
  static values = { end: String } // ISO date of the last open day

  connect() {
    if (!this.endValue || this.today <= this.endValue) return

    this.openTargets.forEach((element) => (element.hidden = true))
    this.closedTargets.forEach((element) => (element.hidden = false))
  }

  get today() {
    const now = new Date()
    const pad = (n) => String(n).padStart(2, "0")
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  }
}
