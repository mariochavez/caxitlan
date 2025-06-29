class DeviceWarning < Bridgetown::Component
  def initialize(message: nil)
    @message = message || default_message
  end

  private

  def default_message
    "Caxitlán está optimizado para tablets y computadoras."
  end
end
