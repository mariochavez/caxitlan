import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["canvas"]
  static values = {
    initialBox: { type: String, default: "box-2" }
  }

  connect() {
    const internalNavigation = sessionStorage.getItem('internal-navigation');

    // Check if we have a saved position
    const savedPosition = this.getSavedScrollPosition();

    if (savedPosition && internalNavigation == "true") {
      // Always restore saved position if it exists
      this.element.scrollLeft = savedPosition.left;
      this.element.scrollTop = savedPosition.top;
    } else {
      // Only center on initial box if no saved position
      setTimeout(() => {
        this.centerOnInitialBox();
      }, 100);
    }

    // Mark as ready to show
    this.element.setAttribute('data-viewport-navigation-ready', 'true');

    // Save scroll position before navigation
    this.saveScrollPosition = this.saveScrollPosition.bind(this);
    document.addEventListener('turbo:before-cache', this.saveScrollPosition);

    // Also save on scroll with debouncing
    this.saveScrollDebounced = this.debounce(() => {
      this.saveScrollPosition();
    }, 300);
    this.element.addEventListener('scroll', this.saveScrollDebounced);
  }

  disconnect() {
    document.removeEventListener('turbo:before-cache', this.saveScrollPosition);
    this.element.removeEventListener('scroll', this.saveScrollDebounced);
  }

  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  centerOnInitialBox() {
    const box = this.element.querySelector(`#${this.initialBoxValue}`)
    if (!box) {
      console.warn(`Box with id "${this.initialBoxValue}" not found`)
      return
    }

    // Calculate position immediately
    const boxRect = box.getBoundingClientRect()
    const containerRect = this.element.getBoundingClientRect()

    const targetX = box.offsetLeft - (containerRect.width / 2) + (boxRect.width / 2)
    const targetY = box.offsetTop - (containerRect.height / 2) + (boxRect.height / 2)

    // Set scroll position immediately (no animation on initial load)
    this.element.scrollLeft = targetX;
    this.element.scrollTop = targetY;
  }

  saveScrollPosition() {
    const position = {
      left: this.element.scrollLeft,
      top: this.element.scrollTop,
      timestamp: Date.now()
    };

    // Save to session storage with page URL as key
    const key = `viewport-scroll-${window.location.pathname}`;
    sessionStorage.setItem(key, JSON.stringify(position));
  }

  getSavedScrollPosition() {
    const key = `viewport-scroll-${window.location.pathname}`;
    const saved = sessionStorage.getItem(key);

    if (saved) {
      try {
        const position = JSON.parse(saved);
        // Check if position is recent (within 5 minutes)
        if (Date.now() - position.timestamp < 5 * 60 * 1000) {
          return position;
        }
      } catch (e) {
        console.error('Error parsing saved scroll position:', e);
      }
    }

    return null;
  }
}
