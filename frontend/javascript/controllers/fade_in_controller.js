// frontend/javascript/controllers/fade_in_controller.js
import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["content"]
  static values = { delay: Number }

  connect() {
    // Default delay of 100ms if not specified
    const delay = this.hasDelayValue ? this.delayValue : 100

    // Start with opacity 0
    this.contentTargets.forEach(target => {
      target.style.opacity = '0'
      target.style.transition = 'opacity 0.8s ease-in-out'
    })

    // Fade in after delay
    setTimeout(() => {
      this.contentTargets.forEach(target => {
        target.style.opacity = '1'
      })
    }, delay)
  }
}
