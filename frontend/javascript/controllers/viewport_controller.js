import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["canvas", "box", "overlay"]

  connect() {
    this.animationId = null
    this.intersectionObserver = null

    // Set up box interactions
    this.setupBoxInteractions()

    // Set up lazy loading for images
    this.setupLazyLoading()

    // Handle the white overlay fade-out
    this.handleOverlayFadeOut()

    // Center viewport on load immediately (while overlay is still visible)
    // This happens behind the overlay
    this.centerOnBox2()
  }

  disconnect() {
    // Clean up intersection observer
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect()
    }

    // Cancel any ongoing animations
    if (this.animationId) {
      cancelAnimationFrame(this.animationId)
    }
  }

  handleOverlayFadeOut() {
    if (!this.hasOverlayTarget) return

    // The viewport continues loading behind this overlay
    // We're just controlling the visual layer on top

    // Wait 5 seconds, then start the fade-out animation
    setTimeout(() => {
      // Set opacity to 0 using inline style to trigger the transition
      this.overlayTarget.style.opacity = '0'

      // Listen for the transition to complete before removing
      this.overlayTarget.addEventListener('transitionend', () => {
        this.overlayTarget.remove()
      }, { once: true })
    }, 5000)
  }

  setupLazyLoading() {
    // Configure intersection observer for lazy loading
    const observerOptions = {
      root: this.element, // Use viewport container as root
      rootMargin: '50px', // Start loading 50px before entering viewport
      threshold: 0.01 // Trigger when just 1% visible
    }

    this.intersectionObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          this.loadImage(entry.target)
        }
      })
    }, observerOptions)

    // Observe all image containers
    this.boxTargets.forEach(box => {
      const img = box.querySelector('img')
      if (img && !img.dataset.loaded) {
        // Mark as lazy load candidate
        img.dataset.lazy = 'true'

        // Store original src and clear it for lazy loading
        if (!img.dataset.src) {
          img.dataset.src = img.src
          img.src = this.createPlaceholderDataURL(img.width || 300, img.height || 200)
        }

        this.intersectionObserver.observe(box)
      }
    })
  }

  loadImage(box) {
    const img = box.querySelector('img[data-lazy="true"]')
    if (!img || img.dataset.loaded) return

    // Create new image to preload
    const tempImg = new Image()

    // Add loading styles
    img.classList.add('loading')

    tempImg.onload = () => {
      // Fade transition
      img.style.transition = 'opacity 0.3s ease-in-out'
      img.style.opacity = '0'

      setTimeout(() => {
        img.src = tempImg.src
        img.style.opacity = '1'
        img.classList.remove('loading')
        img.dataset.loaded = 'true'

        // Stop observing this box
        this.intersectionObserver.unobserve(box)
      }, 50)
    }

    tempImg.onerror = () => {
      console.warn(`Failed to load image: ${img.dataset.src}`)
      img.classList.remove('loading')
      // Could set a fallback image here
    }

    // Start loading the actual image
    tempImg.src = img.dataset.src
  }

  createPlaceholderDataURL(width, height) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')

    // Create a subtle gradient placeholder
    const gradient = ctx.createLinearGradient(0, 0, width, height)
    gradient.addColorStop(0, '#f0f0f0')
    gradient.addColorStop(1, '#e0e0e0')

    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)

    // Add a subtle loading indicator
    ctx.fillStyle = '#c0c0c0'
    ctx.font = '16px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('Loading...', width / 2, height / 2)

    return canvas.toDataURL()
  }

  setupBoxInteractions() {
    this.boxTargets.forEach(box => {
      box.addEventListener('click', (e) => {
        e.stopPropagation()
        this.handleBoxClick(box)
      })

      box.addEventListener('mouseenter', () => {
        // Extract current rotation and apply scale
        const currentTransform = box.style.transform
        const rotationMatch = currentTransform.match(/rotate\((-?\d+)deg\)/)
        const rotation = rotationMatch ? rotationMatch[1] : 0

        box.style.transform = `rotate(${rotation}deg) scale(1.02)`
        box.style.zIndex = '10'
      })

      box.addEventListener('mouseleave', () => {
        // Extract current rotation and remove scale
        const currentTransform = box.style.transform
        const rotationMatch = currentTransform.match(/rotate\((-?\d+)deg\)/)
        const rotation = rotationMatch ? rotationMatch[1] : 0

        box.style.transform = `rotate(${rotation}deg)`
        box.style.zIndex = '1'
      })
    })
  }

  handleBoxClick(box) {
    const boxId = box.dataset.boxId
    const contentType = box.dataset.contentType

    // Dispatch custom event for box interaction
    this.dispatch('box-clicked', {
      detail: {
        boxId,
        contentType
      }
    })

    // You can add lightbox or modal functionality here
    console.log(`Box ${boxId} clicked - Type: ${contentType}`)
  }

  centerViewport() {
    const container = this.element
    const canvas = this.canvasTarget

    // Calculate center position
    const centerX = (canvas.offsetWidth - container.offsetWidth) / 2
    const centerY = (canvas.offsetHeight - container.offsetHeight) / 2

    // Smooth scroll to center
    container.scrollTo({
      left: centerX,
      top: centerY,
      behavior: 'smooth'
    })
  }

  centerOnBox2() {
    // Wait a bit for initial render to complete
    setTimeout(() => {
      this.scrollToBox('box-2')
    }, 100)
  }

  // Public method to scroll to a specific box
  scrollToBox(boxId) {
    const box = this.boxTargets.find(b => b.dataset.boxId === boxId)
    if (!box) return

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
}
