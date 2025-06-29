class PhotoBox < Bridgetown::Component
  def initialize(box:, lazy_load: true)
    @box = box
    @lazy_load = lazy_load
  end
end
