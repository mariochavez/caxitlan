import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["overlay", "image", "placeholder"]
  static values = {
    src: String,
    loaded: { type: Boolean, default: false }
  }

  connect() {
    this.setupIntersectionObserver()

    // Add context menu prevention to the overlay
    if (this.hasOverlayTarget) {
      this.overlayTarget.addEventListener('contextmenu', this.preventContextMenu)
    }
  }

  disconnect() {
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect()
    }

    if (this.hasOverlayTarget) {
      this.overlayTarget.removeEventListener('contextmenu', this.preventContextMenu)
    }
  }

  setupIntersectionObserver() {
    const options = {
      root: null,
      rootMargin: '100px',
      threshold: 0.01
    }

    this.intersectionObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          this.loadImage()
        }
      })
    }, options)

    this.intersectionObserver.observe(this.element)
  }

  loadImage() {
    if (this.loadedValue) return

    const container = this.element.querySelector('div')
    if (!container || !this.hasImageTarget) return

    const tempImg = new Image()

    // Add loading state
    container.classList.add('loading')
    if (this.hasPlaceholderTarget) {
      this.placeholderTarget.setAttribute('data-loading', 'true')
    }

    tempImg.onload = () => {
      container.classList.remove('loading')

      // Update placeholder state
      if (this.hasPlaceholderTarget) {
        this.placeholderTarget.removeAttribute('data-loading')
        this.placeholderTarget.setAttribute('data-loaded', 'true')
      }

      // Fade in image
      this.imageTarget.src = this.srcValue
      this.imageTarget.classList.remove('opacity-0')
      this.imageTarget.classList.add('opacity-100')

      this.loadedValue = true
      this.intersectionObserver.disconnect()
      this.dispatch('loaded', { bubbles: true })
    }

    tempImg.onerror = () => {
      console.warn(`Failed to load image: ${this.srcValue}`)
      container.classList.remove('loading')
      if (this.hasPlaceholderTarget) {
        this.placeholderTarget.removeAttribute('data-loading')
      }
    }

    tempImg.src = this.srcValue
  }

  preventContextMenu(event) {
    event.preventDefault()
    return false
  }
}
