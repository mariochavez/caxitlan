class ExplorationItem < Bridgetown::Component
  def initialize(item:)
    @item = item
  end

  private

  attr_reader :item

  def photo?
    item.content_type == "photo"
  end

  def space?
    item.content_type == "space"
  end

  def aspect_ratio_class
    (item.direction == "portrait") ? "aspect-[4/5]" : "aspect-[5/4]"
  end
end
