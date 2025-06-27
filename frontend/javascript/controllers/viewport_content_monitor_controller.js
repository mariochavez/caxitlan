import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static values = {
    targetBox: { type: String, default: "box-2" },
    nearbyThreshold: { type: Number, default: 500 } // pixels
  }

  connect() {
    this.loadedImages = new Set()
    this.targetBoxElement = null

    // Find the target box
    this.findTargetBox()

    // Start monitoring
    if (this.targetBoxElement) {
      this.monitorContent()
    }
  }

  findTargetBox() {
    this.targetBoxElement = this.element.querySelector(`#${this.targetBoxValue}`)
    if (!this.targetBoxElement) {
      console.warn(`Target box "${this.targetBoxValue}" not found`)
    }
  }

  monitorContent() {
    // Get target box position
    const targetRect = this.targetBoxElement.getBoundingClientRect()
    const targetCenterX = this.targetBoxElement.offsetLeft + (targetRect.width / 2)
    const targetCenterY = this.targetBoxElement.offsetTop + (targetRect.height / 2)

    // Find all nearby boxes
    const nearbyBoxes = this.findNearbyBoxes(targetCenterX, targetCenterY)

    // Check if target box has an image
    const targetImage = this.targetBoxElement.querySelector('img')
    if (targetImage) {
      if (targetImage.complete && targetImage.naturalHeight !== 0) {
        // Image already loaded
        this.checkIfContentReady(nearbyBoxes)
      } else {
        // Wait for image to load
        targetImage.addEventListener('load', () => {
          this.checkIfContentReady(nearbyBoxes)
        })
      }
    } else {
      // No image in target box, check nearby content
      this.checkIfContentReady(nearbyBoxes)
    }

    // Listen for lazy image loaded events
    this.element.addEventListener('lazy-image:loaded', (event) => {
      this.handleImageLoaded(event.target, nearbyBoxes)
    })
  }

  findNearbyBoxes(centerX, centerY) {
    const allBoxes = this.element.querySelectorAll('.viewport-box')
    const nearbyBoxes = []

    allBoxes.forEach(box => {
      if (box === this.targetBoxElement) return // Skip the target box itself

      const boxRect = box.getBoundingClientRect()
      const boxCenterX = box.offsetLeft + (boxRect.width / 2)
      const boxCenterY = box.offsetTop + (boxRect.height / 2)

      // Calculate distance
      const distance = Math.sqrt(
        Math.pow(boxCenterX - centerX, 2) +
        Math.pow(boxCenterY - centerY, 2)
      )

      if (distance <= this.nearbyThresholdValue) {
        nearbyBoxes.push(box)
      }
    })

    return nearbyBoxes
  }

  handleImageLoaded(imageContainer, nearbyBoxes) {
    const box = imageContainer.closest('.viewport-box')
    if (!box) return

    this.loadedImages.add(box.id)
    this.checkIfContentReady(nearbyBoxes)
  }

  checkIfContentReady(nearbyBoxes) {
    // Check if target box content is loaded
    const targetLoaded = this.isBoxContentLoaded(this.targetBoxElement)

    if (!targetLoaded) return

    // Check if at least some nearby boxes are loaded
    const nearbyLoaded = nearbyBoxes.filter(box => this.isBoxContentLoaded(box))

    // Consider content ready if target is loaded and at least 50% of nearby boxes
    if (nearbyLoaded.length >= nearbyBoxes.length * 0.5) {
      // Dispatch event that content is ready
      document.dispatchEvent(new CustomEvent('viewport:content-ready', {
        detail: {
          targetBox: this.targetBoxValue,
          loadedCount: nearbyLoaded.length + 1,
          totalNearby: nearbyBoxes.length
        }
      }))
    }
  }

  isBoxContentLoaded(box) {
    const img = box.querySelector('img')
    if (!img) return true // No image means content is "loaded"

    // Check if it's a lazy-loaded image
    if (img.dataset.lazy === 'true' || img.dataset.src) {
      return this.loadedImages.has(box.id)
    }

    // Regular image
    return img.complete && img.naturalHeight !== 0
  }
}
