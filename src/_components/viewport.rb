class Viewport < Bridgetown::Component
  attr_reader :boxes, :viewport

  def initialize(boxes: [], viewport: {})
    @boxes = boxes
    @viewport = viewport.merge(default_viewport_config)
  end

  private

  def default_viewport_config
    {
      width: 4964,
      height: 2690,
      split_x: 2283
    }
  end
end
