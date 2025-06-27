import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static values = {
    src: String,
    loaded: { type: Boolean, default: false }
  }

  connect() {
    if (this.loadedValue) return

    // Set up intersection observer
    this.setupIntersectionObserver()
  }

  disconnect() {
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect()
    }
  }

  setupIntersectionObserver() {
    const options = {
      root: null, // Use viewport as root
      rootMargin: '50px',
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

    const img = this.element.querySelector('img')
    if (!img) return

    // Create new image to preload
    const tempImg = new Image()

    // Add loading class
    img.classList.add('loading')

    tempImg.onload = () => {
      // Fade transition
      img.style.transition = 'opacity 0.3s ease-in-out'
      img.style.opacity = '0'

      setTimeout(() => {
        img.src = this.srcValue
        img.style.opacity = '1'
        img.classList.remove('loading')
        this.loadedValue = true

        // Stop observing
        this.intersectionObserver.disconnect()

        // Dispatch loaded event
        this.dispatch('loaded', { bubbles: true })
      }, 50)
    }

    tempImg.onerror = () => {
      console.warn(`Failed to load image: ${this.srcValue}`)
      img.classList.remove('loading')
      this.dispatch('error', { detail: { src: this.srcValue } })
    }

    // Start loading
    tempImg.src = this.srcValue
  }
}
