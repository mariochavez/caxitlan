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
    this.handleContentLoaded = this.handleContentLoaded.bind(this)
    document.addEventListener('viewport:content-ready', this.handleContentLoaded)

    // Set up auto fade-out timeout as a fallback
    this.autoFadeOutTimeout = setTimeout(() => {
      console.log('Auto fade-out triggered after timeout')
      this.handleContentLoaded({ detail: { source: 'timeout' } })
    }, this.autoFadeOutDelayValue)
  }

  disconnect() {
    document.removeEventListener('viewport:content-ready', this.handleContentLoaded)

    // Clear the timeout if it hasn't fired yet
    if (this.autoFadeOutTimeout) {
      clearTimeout(this.autoFadeOutTimeout)
    }
  }

  shouldSkipAnimation() {
    // Method 1: Check Turbo visit type
    // Turbo adds data attributes during navigation
    const turboVisitAction = document.documentElement.getAttribute('data-turbo-visit-action');
    if (turboVisitAction === 'advance' || turboVisitAction === 'restore') {
      // This is internal Turbo navigation
      return true;
    }

    // Method 2: Check if this is a Turbo cache preview
    if (document.documentElement.hasAttribute('data-turbo-preview')) {
      return true;
    }

    // Method 3: Check session storage for a flag
    // This is more reliable for detecting internal navigation
    const isInternalNav = sessionStorage.getItem('internal-navigation');
    if (isInternalNav === 'true') {
      // Clear the flag
      sessionStorage.removeItem('internal-navigation');
      return true;
    }

    // Method 4: Fallback to referrer check
    const referrer = document.referrer;

    // If no referrer, it's a direct visit, bookmark, or external link
    if (!referrer) {
      return false;
    }

    try {
      const referrerUrl = new URL(referrer);
      const currentUrl = new URL(window.location.href);

      // Check if same origin
      return referrerUrl.origin === currentUrl.origin;
    } catch (e) {
      // If URL parsing fails, assume external
      return false;
    }
  }

  animateText() {
    if (!this.hasTextTarget) return

    // Split text into individual letters for wave animation
    const text = this.textTarget.textContent
    this.textTarget.innerHTML = text.split('').map((letter, index) =>
      `<span style="animation-delay: ${index * 0.1}s">${letter}</span>`
    ).join('')

    // Fill text after specified delay
    setTimeout(() => {
      this.textTarget.classList.add('filled')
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

    // Log the source of the fade-out trigger
    if (event.detail && event.detail.source === 'timeout') {
      console.log('Overlay fading out due to timeout')
    } else {
      console.log('Overlay fading out due to content-ready event')
    }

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
