# frozen_string_literal: true

# Image pipeline for the photographs (spec: Images).
#
#   bundle exec rake images:build SRC=~/Pictures/Caxitlan/masters [FORCE=1]
#   bundle exec rake images:check
#   bundle exec rake images:clean SRC=...
#
# Masters stay out of Git and are named after the photo id: 01.jpg, 02.tif, …
# Outputs go to src/images/fotos/ with a content hash in the name, and
# src/_data/imagenes.json maps each photo to its files. ancho, alto and color
# are written back into src/_data/fotografias.yml.

require "digest"
require "json"
require "yaml"
require "fileutils"

module ImagePipeline
  DATA = "src/_data/fotografias.yml"
  MANIFEST = "src/_data/imagenes.json"
  OUT = "src/images/fotos"
  MASTER_EXT = %w[jpg jpeg tif tiff png webp].freeze

  # Starting values from the spec; settle after comparing hard photos against
  # the masters (open decision 7).
  QUALITY = {
    grid: { widths: [320, 480, 640], avif: 50, webp: 75 },
    sequence: { widths: [960, 1280, 1600, 2048, 2560], avif: 55, webp: 80 }
  }.freeze
  AVIF_EFFORT = 4
  SHARE = { width: 1200, height: 630, quality: 82, background: [255, 255, 255] }.freeze

  module_function

  def fotos
    YAML.safe_load_file(DATA)
  end

  def manifest
    File.exist?(MANIFEST) ? JSON.parse(File.read(MANIFEST)) : {}
  end

  def write_manifest(data)
    File.write(MANIFEST, "#{JSON.pretty_generate(data.sort.to_h)}\n")
  end

  def master_for(src, id)
    MASTER_EXT.lazy.flat_map { |ext| [ext, ext.upcase] }
      .map { |ext| File.join(src, "#{id}.#{ext}") }
      .find { |path| File.exist?(path) }
  end

  def up_to_date?(entry, master)
    return false unless entry

    files = entry.fetch("files", []).map { |f| File.join(OUT, f) }
    files.any? && files.all? { |f| File.exist?(f) && File.mtime(f) > File.mtime(master) }
  end

  # Saves through a temp file, then renames it with a short hash of its bytes,
  # so a changed photo always gets a new URL (the files are cached immutably).
  def save_hashed(image, base, ext, **options)
    tmp = File.join(OUT, ".tmp-#{base}.#{ext}")
    image.write_to_file(tmp, **options)
    hash = Digest::SHA256.file(tmp).hexdigest[0, 6]
    name = "#{base}-#{hash}.#{ext}"
    FileUtils.mv(tmp, File.join(OUT, name))
    name
  end

  def load(master, width)
    # thumbnail shrinks on load (low memory even at 8,192 px), autorotates and
    # converts from the embedded profile (Adobe RGB, ProPhoto) to sRGB.
    Vips::Image.thumbnail(master, width, size: :down, export_profile: "srgb")
  end

  def sharpen(image)
    image.sharpen(sigma: 0.5, x1: 2, m1: 0, m2: 1.5)
  end

  # Strip EXIF and GPS; keep the sRGB profile and IPTC/XMP (copyright, creator).
  def keep
    %i[icc iptc xmp]
  end

  def dominant_color(master)
    small = Vips::Image.thumbnail(master, 32, export_profile: "srgb")
    small = small.extract_band(0, n: 3) if small.bands > 3
    r, g, b = (0...3).map { |band| small.extract_band(band).avg.round.clamp(0, 255) }
    format("#%02x%02x%02x", r, g, b)
  end

  def build_one(foto, master, share: nil)
    id = foto.fetch("id")
    base = foto.fetch("archivo")
    source_width = Vips::Image.new_from_file(master).autorot.width
    files = []
    sizes = {}

    QUALITY.each do |profile, settings|
      widths = settings[:widths].select { |w| w <= source_width } # never upscale
      # A master narrower than the largest size also serves at its own width.
      widths << source_width if profile == :sequence && source_width < settings[:widths].max && !widths.include?(source_width)
      widths.each do |width|

        image = sharpen(load(master, width))
        avif = save_hashed(image, "#{base}-#{width}", "avif", Q: settings[:avif], effort: AVIF_EFFORT, keep:)
        webp = save_hashed(image, "#{base}-#{width}", "webp", Q: settings[:webp], keep:)
        files.push(avif, webp)
        (sizes[profile.to_s] ||= []) << { "w" => width, "avif" => avif, "webp" => webp }
      end
    end

    full = load(master, source_width)
    entry = {
      "ancho" => full.width,
      "alto" => full.height,
      "color" => dominant_color(master),
      "sizes" => sizes
    }

    # Share images: "og" is cropped to fill 1200 × 630 (home); "og_fit" shows
    # the whole photo on the page background (sequence).
    Array(share).each do |mode|
      key = mode == :crop ? "og" : "og_fit"
      name = save_hashed(share_image(master, mode), "#{base}-#{key.tr("_", "-")}", "jpg", Q: SHARE[:quality], keep:)
      files << name
      entry[key] = { "src" => name, "width" => SHARE[:width], "height" => SHARE[:height] }
    end

    entry["files"] = files.sort
    puts "  #{id}: #{files.size} files, #{entry["ancho"]}×#{entry["alto"]}, #{entry["color"]}"
    entry
  end

  # :crop fills 1200 × 630; :fit places the whole photo on the page
  # background, so vertical photos get side margins.
  def share_image(master, mode)
    if mode == :crop
      Vips::Image.thumbnail(master, SHARE[:width], height: SHARE[:height], crop: :attention, export_profile: "srgb")
    else
      photo = Vips::Image.thumbnail(master, SHARE[:width], height: SHARE[:height], size: :down, export_profile: "srgb")
      photo = photo.extract_band(0, n: 3) if photo.bands > 3
      photo.gravity(:centre, SHARE[:width], SHARE[:height], extend: :background, background: SHARE[:background])
    end
  end

  # Rewrites only the ancho/alto/color lines of each entry, keeping the file's
  # comments and layout.
  def write_back(entries)
    text = File.read(DATA)
    blocks = text.split(/(?=^- id: )/)
    blocks.map! do |block|
      id = block[/\A- id: "?([^"\n]+)"?/, 1]
      entry = id && entries[id]
      next block unless entry

      block.sub(/^  ancho: .*$/, "  ancho: #{entry["ancho"]}")
        .sub(/^  alto: .*$/, "  alto: #{entry["alto"]}")
        .sub(/^  color: .*$/, "  color: \"#{entry["color"]}\"")
    end
    File.write(DATA, blocks.join)
  end

  def remove_files(entry)
    entry&.fetch("files", [])&.each { |f| FileUtils.rm_f(File.join(OUT, f)) }
  end
end

namespace :images do
  desc "Generate AVIF/WebP sizes and share images from masters (SRC=dir, FORCE=1 rebuilds all)"
  task :build do
    require "vips"
    src = File.expand_path(ENV.fetch("SRC") { abort "Pass SRC=path/to/masters" })
    abort "#{src} is not a folder" unless File.directory?(src)
    force = ENV["FORCE"] == "1"

    FileUtils.mkdir_p(ImagePipeline::OUT)
    fotos = ImagePipeline.fotos
    manifest = ImagePipeline.manifest
    updated = {}
    missing = []

    fotos.each_with_index do |foto, index|
      id = foto.fetch("id")
      master = ImagePipeline.master_for(src, id)
      next missing << id unless master

      # The first photo also gets a cropped share image, used for the home
      # page until a photo is marked og: true (open decision 6).
      share = []
      share << :crop if foto["og"] || index.zero?
      share << :fit if index.zero?
      entry = manifest[id]
      has = entry ? %w[og og_fit].select { |key| entry.key?(key) } : []
      wanted = share.map { |mode| mode == :crop ? "og" : "og_fit" }
      next if !force && ImagePipeline.up_to_date?(entry, master) && has.sort == wanted.sort

      ImagePipeline.remove_files(entry)
      manifest[id] = updated[id] = ImagePipeline.build_one(foto, master, share:)
      ImagePipeline.write_manifest(manifest) # save as we go; a long run can be resumed
    end

    ImagePipeline.write_back(updated) if updated.any?
    puts "Built #{updated.size}, up to date #{fotos.size - updated.size - missing.size}."
    puts "No master for: #{missing.join(", ")}" if missing.any?
  end

  desc "List photos missing alt text, place or date"
  task :check do
    problems = ImagePipeline.fotos.filter_map do |foto|
      gaps = []
      gaps << "alt_es" if foto["alt_es"].to_s.strip.empty?
      gaps << "alt_en" if foto["alt_en"].to_s.strip.empty?
      gaps << "lugar" if foto["lugar"].to_s.strip.empty? || foto["lugar"].start_with?("[")
      gaps << "municipio" if foto["municipio"].to_s.strip.empty? || foto["municipio"].start_with?("[")
      gaps << "fecha" if foto["fecha"].to_s.strip.empty?
      gaps << "imágenes" unless ImagePipeline.manifest.key?(foto["id"])
      "#{foto["id"]}: #{gaps.join(", ")}" if gaps.any?
    end
    puts problems.empty? ? "All photos complete." : problems
  end

  desc "Remove generated files whose photo left fotografias.yml or whose master is gone (SRC=dir)"
  task :clean do
    ids = ImagePipeline.fotos.map { |f| f["id"] }
    if ENV["SRC"]
      src = File.expand_path(ENV["SRC"])
      ids.select! { |id| ImagePipeline.master_for(src, id) }
    end
    manifest = ImagePipeline.manifest
    gone = manifest.keys - ids
    gone.each { |id| ImagePipeline.remove_files(manifest.delete(id)) }
    known = manifest.values.flat_map { |e| e["files"] }
    orphans = Dir.children(ImagePipeline::OUT).reject { |f| known.include?(f) } if Dir.exist?(ImagePipeline::OUT)
    orphans&.each { |f| FileUtils.rm_f(File.join(ImagePipeline::OUT, f)) }
    ImagePipeline.write_manifest(manifest)
    puts "Removed #{gone.size} photos and #{orphans&.size.to_i} stray files."
  end
end
