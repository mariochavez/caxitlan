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
    // If only monitoring box-2, simplify the logic
    const targetImage = this.targetBoxElement.querySelector('img')

    if (targetImage) {
      if (targetImage.complete && targetImage.naturalHeight !== 0) {
        this.dispatchContentReady()
      } else {
        targetImage.addEventListener('load', () => {
          this.dispatchContentReady()
        })
      }
    }
  }

  dispatchContentReady() {
    document.dispatchEvent(new CustomEvent('viewport:content-ready', {
      detail: { targetBox: this.targetBoxValue }
    }))
  }
}
