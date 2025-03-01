class Gallery < Bridgetown::Component
  # @return [Array<Hash>] Collection of photo objects
  attr_reader :photos

  # Initialize the gallery component
  #
  # @param photos [Array<Hash>] Collection of photo objects with id, title, description, x, y, and image
  # @return [void]
  def initialize(photos: [])
    @photos = photos
  end

  # Renders the gallery component template
  #
  # @return [String] Rendered component
  def call
    render(Gallery::Template.new(photos: photos))
  end

  # Template class for the Gallery component
  class Template < Bridgetown::Component
    # @return [Array<Hash>] Collection of photo objects
    attr_reader :photos

    # Initialize the template
    #
    # @param photos [Array<Hash>] Collection of photo objects
    # @return [void]
    def initialize(photos:)
      @photos = photos
    end
  end
end
