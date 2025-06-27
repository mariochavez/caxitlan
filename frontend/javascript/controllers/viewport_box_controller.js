import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static values = {
    boxId: String,
    contentType: String,
    rotation: { type: Number, default: 0 }
  }

  connect() {
    // Store original transform for hover effects
    this.originalTransform = this.element.style.transform
  }

  click(event) {
    event.stopPropagation()

    // Dispatch custom event for box interaction
    this.dispatch('clicked', {
      detail: {
        boxId: this.boxIdValue,
        contentType: this.contentTypeValue
      }
    })

    console.log(`Box ${this.boxIdValue} clicked - Type: ${this.contentTypeValue}`)
  }

  mouseEnter() {
    this.element.style.transform = `rotate(${this.rotationValue}deg) scale(1.02)`
    this.element.style.zIndex = '10'
  }

  mouseLeave() {
    this.element.style.transform = `rotate(${this.rotationValue}deg)`
    this.element.style.zIndex = '1'
  }
}
