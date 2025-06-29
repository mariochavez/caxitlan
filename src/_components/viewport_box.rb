class ViewportBox < Bridgetown::Component
  def initialize(box:, priority_loading: false)
    @box = box
    @priority_loading = priority_loading
  end

  private

  def photo_box?
    @box[:id] == "box-2" || @priority_loading
  end
end
