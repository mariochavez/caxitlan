import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["text"]
  static values = {
    textFillDelay: { type: Number, default: 3500 },
    minDisplayTime: { type: Number, default: 3000 },
    fadeOutDuration: { type: Number, default: 2000 },
    skipForInternalNavigation: { type: Boolean, default: true },
    autoFadeOutDelay: { type: Number, default: 5000 }
  }

  connect() {
    // Check if we should skip the animation
    if (this.skipForInternalNavigationValue && this.shouldSkipAnimation()) {
      // Remove overlay immediately
      this.element.remove()
      return
    }

    // Force browser to recognize initial state
    this.element.offsetHeight;

    // Track when we started
    this.startTime = Date.now();

    // Start the text animation
    this.animateText()

    // Listen for content loaded event
    this.handleContentLoadedEvent = this.handleContentLoaded.bind(this)
    document.addEventListener('viewport:content-ready', this.handleContentLoadedEvent)

    // Set up auto fade-out timeout as a fallback
    this.autoFadeOutTimeout = setTimeout(() => {
      this.handleContentLoaded({ detail: { source: 'timeout' } })
    }, this.autoFadeOutDelayValue)
  }

  disconnect() {
    document.removeEventListener('viewport:content-ready', this.handleContentLoadedEvent)

    // Clear the timeout if it hasn't fired yet
    if (this.autoFadeOutTimeout) {
      clearTimeout(this.autoFadeOutTimeout)
    }
  }

  shouldSkipAnimation() {
    // Keep only the most reliable method
    const isInternalNav = sessionStorage.getItem('internal-navigation');
    if (isInternalNav === 'true') {
      sessionStorage.removeItem('internal-navigation');
      return true;
    }

    // Fallback to referrer check
    const referrer = document.referrer;
    if (!referrer) {
      return false;
    }

    try {
      const referrerUrl = new URL(referrer);
      const currentUrl = new URL(window.location.href);
      return referrerUrl.origin === currentUrl.origin;
    } catch (e) {
      return false;
    }
  }

  animateText() {
    if (!this.hasTextTarget) return

    const text = this.textTarget.textContent
    // Wave animation is handled by CSS .wave-text span
    this.textTarget.innerHTML = text.split('').map((letter, index) =>
      `<span style="animation-delay: ${index * 0.1}s">${letter}</span>`
    ).join('')

    setTimeout(() => {
      // Use data attribute for filled state
      this.textTarget.setAttribute('data-filled', 'true')
    }, this.textFillDelayValue)
  }

  handleContentLoaded(event) {
    // Prevent multiple fade-outs
    if (this.fadeOutStarted) return
    this.fadeOutStarted = true

    // Clear the auto fade-out timeout since we received the event
    if (this.autoFadeOutTimeout) {
      clearTimeout(this.autoFadeOutTimeout)
    }

    // Calculate how long we've been displaying
    const displayTime = Date.now() - this.startTime;
    const remainingMinTime = Math.max(0, this.minDisplayTimeValue - displayTime);

    // Ensure we show for at least the minimum time
    setTimeout(() => {
      this.startFadeOut()
    }, remainingMinTime)
  }

  startFadeOut() {
    // Simply add opacity-0 class, transition is already set
    this.element.classList.add('opacity-0')
    this.element.classList.remove('opacity-100')

    this.element.addEventListener('transitionend', (event) => {
      if (event.propertyName === 'opacity' && event.target === this.element) {
        this.element.remove()
      }
    })
  }
}
