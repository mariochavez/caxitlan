import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["text"]
  static values = {
    textFillDelay: { type: Number, default: 3500 },
    minDisplayTime: { type: Number, default: 3000 },
    fadeOutDuration: { type: Number, default: 2000 }
  }

  connect() {
    // Force browser to recognize initial state
    this.element.offsetHeight;

    // Track when we started
    this.startTime = Date.now();

    // Start the text animation
    this.animateText()

    // Listen for content loaded event
    this.handleContentLoaded = this.handleContentLoaded.bind(this)
    document.addEventListener('viewport:content-ready', this.handleContentLoaded)
  }

  disconnect() {
    document.removeEventListener('viewport:content-ready', this.handleContentLoaded)
  }

  animateText() {
    if (!this.hasTextTarget) return

    // Fill text after specified delay
    setTimeout(() => {
      this.textTarget.classList.add('filled')
    }, this.textFillDelayValue)
  }

  handleContentLoaded(event) {
    // Calculate how long we've been displaying
    const displayTime = Date.now() - this.startTime;
    const remainingMinTime = Math.max(0, this.minDisplayTimeValue - displayTime);

    // Ensure we show for at least the minimum time
    setTimeout(() => {
      this.startFadeOut()
    }, remainingMinTime)
  }

  startFadeOut() {
    // Add fade-out class to trigger the CSS transition
    this.element.classList.add('fade-out')

    // Remove element after fade completes
    this.element.addEventListener('transitionend', (event) => {
      // Make sure we're listening to the opacity transition on the overlay itself
      if (event.propertyName === 'opacity' && event.target === this.element) {
        this.element.remove()
        // Dispatch event that overlay is gone
        this.dispatch('removed')
      }
    })
  }
}
