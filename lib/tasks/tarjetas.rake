# frozen_string_literal: true

# Share cards (Open Graph images): 1200 × 630, one per page and language.
# A photograph fills the left 504 px (4:5); the right side carries the site's
# type: a Plex Mono eyebrow, the title in Newsreader Light, a line of text and
# the signature. Text comes from `tarjetas:` in src/_locales/*.yml, dates from
# Fechas (plugins/fechas.rb), photos from the generated files in
# src/images/fotos (so masters are not needed).
#
#   bin/bridgetown tarjetas:build
#
# Writes src/images/tarjetas/<page>-<locale>-<hash>.jpg and
# src/_data/tarjetas.json, which the SEO helpers read for og:image.

# Pango on macOS uses CoreText unless told otherwise, and CoreText ignores
# fontfile: force fontconfig so the card fonts in lib/og/fonts are found.
ENV["PANGOCAIRO_BACKEND"] ||= "fc"

module Tarjetas
  ROOT = File.expand_path("../..", __dir__)
  FONTS = File.join(ROOT, "lib/og/fonts")
  OUT_DIR = File.join(ROOT, "src/images/tarjetas")
  DATA = File.join(ROOT, "src/_data")
  MANIFEST = File.join(DATA, "tarjetas.json")
  LOCALES = %w[es en].freeze
  PAGES = %w[home secuencia texto exposicion].freeze

  W = 1200
  H = 630
  PHOTO_W = 504
  MARGIN = 64
  TEXT_X = PHOTO_W + MARGIN
  TEXT_W = W - TEXT_X - MARGIN

  WHITE = [255, 255, 255].freeze
  INK = [17, 17, 17].freeze
  SOFT = [85, 85, 85].freeze
  QUIET = [102, 102, 102].freeze

  DISPLAY = ["newsreader-display-light.ttf", "Caxitlan Card Display"].freeze
  TEXT = ["newsreader-text-light.ttf", "Caxitlan Card Text"].freeze
  MONO = ["plex-mono-regular.ttf", "Caxitlan Card Mono"].freeze

  module_function

  def build
    require "vips"
    require "json"
    require "yaml"
    require "digest"
    require "fileutils"
    require_relative "../../plugins/fechas"

    FileUtils.mkdir_p(OUT_DIR)
    manifest = {}
    PAGES.each do |page|
      LOCALES.each do |locale|
        spec = card_spec(page, locale)
        image = draw(**spec)
        bytes = image.jpegsave_buffer(Q: 84, strip: true, optimize_coding: true, interlace: true)
        name = "#{page}-#{locale}-#{Digest::SHA256.hexdigest(bytes)[0, 6]}.jpg"
        File.binwrite(File.join(OUT_DIR, name), bytes) unless File.exist?(File.join(OUT_DIR, name))
        (manifest[page] ||= {})[locale] = { "src" => name, "width" => W, "height" => H, "foto" => spec[:foto_id] }
        puts "  #{name} (#{bytes.bytesize / 1024} KB)"
      end
    end

    keep = manifest.values.flat_map(&:values).map { |entry| entry["src"] }
    (Dir.children(OUT_DIR) - keep).each { |old| File.delete(File.join(OUT_DIR, old)) }
    File.write(MANIFEST, JSON.pretty_generate(manifest) + "\n")
    puts "Wrote #{keep.size} cards and #{MANIFEST.sub("#{ROOT}/", "")}"
  end

  # --- Content ---------------------------------------------------------------

  def card_spec(page, locale)
    t = YAML.load_file(File.join(ROOT, "src/_locales/#{locale}.yml"))[locale]["tarjetas"]
    exposicion = YAML.load_file(File.join(DATA, "exposicion.yml"), permitted_classes: [Date])
    count = fotos.size
    foto = foto_for(page)

    if page == "exposicion"
      {
        foto_id: foto["id"], photo: photo_path(foto),
        eyebrow: format(t["exposicion"]["eyebrow"], festival: exposicion.dig("festival", "nombre")),
        title: exposicion["titulo"], title_size: 76,
        lines: [
          [Fechas.rango(exposicion, locale), INK],
          [format(t["exposicion"]["lugar"], sede: exposicion.dig("sede", "nombre")), INK],
          [t["sitio"], QUIET]
        ]
      }
    else
      copy = t[page]
      {
        foto_id: foto["id"], photo: photo_path(foto),
        eyebrow: format(copy["eyebrow"], count:), title: copy["titulo"], title_size: 150,
        body: copy["texto"],
        lines: [[t["firma"], INK], [t["sitio"], QUIET]]
      }
    end
  end

  def fotos
    @fotos ||= YAML.load_file(File.join(DATA, "fotografias.yml"))
  end

  def manifest_imagenes
    @manifest_imagenes ||= JSON.parse(File.read(File.join(DATA, "imagenes.json")))
  end

  # Home: the photo marked og: true, else the first. Sequence: the first.
  # Texto: the photo marked compartir: texto. Exhibition: the home photo until
  # room views exist (open decision 4).
  def foto_for(page)
    home = fotos.find { |f| f["og"] } || fotos.first
    case page
    when "secuencia" then fotos.first
    when "texto" then fotos.find { |f| f["compartir"] == "texto" } || home
    else home
    end
  end

  def photo_path(foto)
    largest = manifest_imagenes.dig(foto["id"], "sizes", "sequence")&.last or
      abort "No generated images for photo #{foto["id"]}: run images:build first"
    File.join(ROOT, "src/images/fotos", largest["webp"])
  end

  # --- Drawing ---------------------------------------------------------------

  def draw(photo:, eyebrow:, title:, title_size:, lines:, body: nil, **)
    canvas = Vips::Image.black(W, H, bands: 3).new_from_image(WHITE).copy(interpretation: :srgb)
    picture = Vips::Image.thumbnail(photo, PHOTO_W, height: H, crop: :attention).colourspace(:srgb)
    canvas = canvas.insert(picture.extract_band(0, n: 3), 0, 0)

    canvas = paint(canvas, text(eyebrow.upcase, MONO, 17, tracking: 1.6), TEXT_X, MARGIN, QUIET)

    # Long titles step down until they fit in three lines' worth of space.
    size = title_size
    heading = text(title, DISPLAY, size, width: TEXT_W, line_height: 1.0)
    while heading.height > 270 && size > 48
      size -= 4
      heading = text(title, DISPLAY, size, width: TEXT_W, line_height: 1.0)
    end
    title_y = MARGIN + 40
    canvas = paint(canvas, heading, TEXT_X - (size / 40), title_y, INK)

    if body
      paragraph = text(body, TEXT, 28, width: TEXT_W - 24, line_height: 1.3)
      canvas = paint(canvas, paragraph, TEXT_X, title_y + heading.height + 28, SOFT)
    end

    line_h = 26
    y = H - MARGIN - line_h * lines.size
    lines.each_with_index do |(str, color), i|
      canvas = paint(canvas, text(str, MONO, 19), TEXT_X, y + (i * line_h), color)
    end
    canvas
  end

  def text(str, font, size, width: nil, line_height: nil, tracking: 0)
    attrs = []
    attrs << %(letter_spacing="#{(tracking * 1024).round}") unless tracking.zero?
    attrs << %(line_height="#{line_height}") if line_height
    escaped = str.gsub("&", "&amp;").gsub("<", "&lt;").gsub(">", "&gt;")
    markup = attrs.empty? ? escaped : %(<span #{attrs.join(" ")}>#{escaped}</span>)
    options = { fontfile: File.join(FONTS, font[0]), font: "#{font[1]} #{size}", dpi: 72 }
    options[:width] = width if width
    Vips::Image.text(markup, **options)
  end

  # Text masks are one band; colour them and lay them over the canvas.
  def paint(canvas, mask, x, y, color)
    layer = mask.new_from_image(color).copy(interpretation: :srgb).bandjoin(mask)
    canvas.composite2(layer, :over, x:, y:)
  end
end

namespace :tarjetas do
  desc "Draw the share cards (Open Graph images) for every page and language"
  task :build do
    Tarjetas.build
  end
end
