import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["canvas"]
  static values = {
    photos: Array
  }

  connect() {
    console.log("Photo controller connected")
    this.createPhotoFrames()
    this.centerCanvas()
    this.setupInteractions()

    // Handle page reloads and browser navigation (back button)
    window.addEventListener('pageshow', (event) => {
      // If the page is loaded from cache (back button navigation)
      if (event.persisted) {
        this.centerCanvas()
      }
    })

    // Additional listener for Turbo navigation
    document.addEventListener('turbo:load', () => {
      this.centerCanvas()
    })
  }

  createPhotoFrames() {
    this.photosValue.forEach(photo => {
      const frame = document.createElement('div')
      frame.className = 'photo-frame'
      frame.style.left = `${photo.x}px`
      frame.style.top = `${photo.y}px`

      // Set dimensions based on aspect ratio
      if (photo.aspect_ratio === 'portrait') {
        frame.style.width = '512px'
        frame.style.height = '768px'
      } else {
        frame.style.width = '768px'
        frame.style.height = '512px'
      }

      const img = document.createElement('img')
      img.src = photo.image
      img.alt = photo.title

      const content = document.createElement('div')
      content.className = 'photo-content'

      const title = document.createElement('h2')
      title.className = 'photo-title'
      title.textContent = photo.title

      const description = document.createElement('p')
      description.className = 'photo-description'
      description.textContent = photo.description

      content.appendChild(title)
      content.appendChild(description)
      frame.appendChild(img)
      frame.appendChild(content)

      this.canvasTarget.appendChild(frame)
    })
  }

  centerCanvas() {
    // Schedule the centering with a slight delay to ensure DOM is fully loaded
    setTimeout(() => {
      // Calculate the center position
      const canvasWidth = 10000
      const canvasHeight = 10000
      const centerX = (canvasWidth / 2) - (window.innerWidth / 2)
      const centerY = (canvasHeight / 2) - (window.innerHeight / 2)

      console.log(centerX, centerY)
      // Scroll to center with smooth behavior
      window.scrollTo({
        left: centerX,
        top: centerY,
        behavior: 'auto' // Use 'auto' instead of 'smooth' to avoid animation conflicts
      })
    }, 100)
  }

  setupInteractions() {
    let isInteracting = false
    let startX, startY
    let scrollLeft, scrollTop
    let lastTouchDistance, currentScale = 1

    // Handle orientation changes on mobile devices
    window.addEventListener('orientationchange', () => {
      // Wait for the orientation change to complete
      setTimeout(() => {
        this.centerCanvas()
      }, 200)
    })

    // Also handle regular resize events for desktop
    window.addEventListener('resize', this.debounce(() => {
      if (!isInteracting) {
        this.centerCanvas()
      }
    }, 250))

    // Mouse events
    document.addEventListener('mousedown', (e) => {
      isInteracting = true
      startX = e.pageX + window.scrollX
      startY = e.pageY + window.scrollY
      document.body.style.cursor = 'grabbing'
    })

    document.addEventListener('mousemove', (e) => {
      if (!isInteracting) return
      e.preventDefault()
      window.scrollTo(startX - e.pageX, startY - e.pageY)
    })

    // Touch events
    document.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        lastTouchDistance = this.getTouchDistance(e.touches)
      } else {
        isInteracting = true
        startX = e.touches[0].pageX - window.scrollX
        startY = e.touches[0].pageY - window.scrollY
        scrollLeft = window.scrollX
        scrollTop = window.scrollY
      }
    })

    document.addEventListener('touchmove', (e) => {
      e.preventDefault()
      if (e.touches.length === 2) {
        const distance = this.getTouchDistance(e.touches)
        const scale = distance / lastTouchDistance
        lastTouchDistance = distance
        currentScale = Math.min(Math.max(currentScale * scale, 0.5), 2)
        this.canvasTarget.style.transform = `scale(${currentScale})`
      } else if (isInteracting) {
        const x = e.touches[0].pageX - window.scrollX
        const y = e.touches[0].pageY - window.scrollY
        const walkX = (x - startX) * 2
        const walkY = (y - startY) * 2
        window.scrollTo({
          left: scrollLeft - walkX,
          top: scrollTop - walkY,
          behavior: 'auto'
        })
      }
    })

    // End interaction events
    const endInteraction = () => {
      isInteracting = false
      document.body.style.cursor = 'grab'
    }

    document.addEventListener('mouseup', endInteraction)
    document.addEventListener('mouseleave', endInteraction)
    document.addEventListener('touchend', endInteraction)
    document.addEventListener('touchcancel', endInteraction)
  }

  // Helper function for touch distance
  getTouchDistance(touches) {
    return Math.hypot(
      touches[0].pageX - touches[1].pageX,
      touches[0].pageY - touches[1].pageY
    )
  }

  // Utility function to debounce frequent events like resize
  debounce(func, wait) {
    let timeout
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout)
        func(...args)
      }
      clearTimeout(timeout)
      timeout = setTimeout(later, wait)
    }
  }
}
