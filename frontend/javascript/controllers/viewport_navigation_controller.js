import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["canvas"]
  static values = {
    initialBox: { type: String, default: "box-2" }
  }

  connect() {
    // Check if we need to restore scroll position
    const savedPosition = this.getSavedScrollPosition();

    if (savedPosition) {
      // Restore saved position immediately
      this.element.scrollLeft = savedPosition.left;
      this.element.scrollTop = savedPosition.top;
    } else {
      // Center on initial box immediately (no delay)
      this.centerOnInitialBox();
    }

    // Mark as ready to show
    this.element.setAttribute('data-viewport-navigation-ready', '');

    // Save scroll position before navigation
    this.saveScrollPosition = this.saveScrollPosition.bind(this);
    document.addEventListener('turbo:before-cache', this.saveScrollPosition);
  }

  disconnect() {
    document.removeEventListener('turbo:before-cache', this.saveScrollPosition);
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

  // Public method to scroll to a specific box with animation
  scrollToBox(boxId) {
    const box = this.element.querySelector(`#${boxId}`)
    if (!box) {
      console.warn(`Box with id "${boxId}" not found`)
      return
    }

    const container = this.element
    const boxRect = box.getBoundingClientRect()
    const containerRect = container.getBoundingClientRect()

    const targetX = box.offsetLeft - (containerRect.width / 2) + (boxRect.width / 2)
    const targetY = box.offsetTop - (containerRect.height / 2) + (boxRect.height / 2)

    // Smooth scroll to box
    container.scrollTo({
      left: targetX,
      top: targetY,
      behavior: 'smooth'
    })
  }

  centerViewport() {
    const canvas = this.canvasTarget

    // Calculate center position
    const centerX = (canvas.offsetWidth - this.element.offsetWidth) / 2
    const centerY = (canvas.offsetHeight - this.element.offsetHeight) / 2

    // Smooth scroll to center
    this.element.scrollTo({
      left: centerX,
      top: centerY,
      behavior: 'smooth'
    })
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
