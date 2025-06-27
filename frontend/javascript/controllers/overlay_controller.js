import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["text"]
  static values = {
    textFillDelay: { type: Number, default: 3500 },
    fadeOutDelay: { type: Number, default: 5000 },
    fadeOutDuration: { type: Number, default: 2000 }
  }

  connect() {
    // Force browser to recognize initial state
    this.element.offsetHeight;

    // Start the animation sequence
    this.animateText()
    this.scheduleFadeOut()
  }

  animateText() {
    if (!this.hasTextTarget) return

    // Fill text after specified delay
    setTimeout(() => {
      this.textTarget.classList.add('filled')
    }, this.textFillDelayValue)
  }

  scheduleFadeOut() {
    // Start fade out after specified delay
    setTimeout(() => {
      this.element.classList.add('fade-out')

      // Remove element after fade completes
      this.element.addEventListener('transitionend', (event) => {
        if (event.propertyName === 'opacity' && event.target === this.element) {
          this.element.remove()
          // Dispatch event that overlay is gone
          this.dispatch('removed')
        }
      })
    }, this.fadeOutDelayValue)
  }
}
