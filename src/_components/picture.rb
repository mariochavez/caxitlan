# A photograph from fotografias.yml as <picture> with AVIF and WebP sources.
#
#   render Picture.new(foto:, perfil: :grid, posicion: i, sizes: "…")
#
# posicion is the image's order on the page: the first is eager with high
# fetch priority, the second eager, the rest lazy (spec: Images).
class Picture < Bridgetown::Component
  attr_reader :foto, :perfil, :posicion, :sizes, :css_class

  def initialize(foto:, perfil:, posicion:, sizes:, css_class: nil)
    @foto = foto
    @perfil = perfil.to_s
    @posicion = posicion
    @sizes = sizes
    @css_class = css_class
  end

  def site = Bridgetown::Current.site

  def entry = site.data.imagenes&.[](foto["id"])

  def render? = !entry.nil?

  def variants = entry.dig("sizes", perfil) || []

  def srcset(format) = variants.map { "/images/fotos/#{it[format]} #{it["w"]}w" }.join(", ")

  def fallback
    middle = variants[variants.size / 2] || variants.last
    "/images/fotos/#{middle["webp"]}"
  end

  def alt = foto["alt_#{site.locale}"].to_s

  def width = entry["ancho"]
  def height = entry["alto"]
  def color = entry["color"] || foto["color"]

  def loading_attributes
    case posicion
    when 0 then { loading: "eager", fetchpriority: "high" }
    when 1 then { loading: "eager" }
    else { loading: "lazy", decoding: "async" }
    end
  end
end
