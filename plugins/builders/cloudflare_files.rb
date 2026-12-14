# frozen_string_literal: true

require "erb"

# Writes Cloudflare Pages' _redirects and _headers into output/ after each
# build (spec: URL map and redirects; Cloudflare _headers). Bridgetown skips
# source files whose names start with an underscore, so they are written here.
class Builders::CloudflareFiles < SiteBuilder
  # The old exploration pages, all folded into the sequence.
  EXPLORACIONES = %w[uno dos tres cuatro cinco seis siete ocho nueve diez].freeze
  # Old file names with an accent (caxitlán-NN.webp) that existed on the site.
  ACENTUADAS = [9, 12, 18, 39, 49, 51, 61, 87, 98, 126].freeze

  HEADERS = <<~TXT
    /_bridgetown/static/*
      Cache-Control: public, max-age=31536000, immutable
    /images/fotos/*
      Cache-Control: public, max-age=31536000, immutable
    /images/tarjetas/*
      Cache-Control: public, max-age=31536000, immutable
    /fonts/*
      Cache-Control: public, max-age=31536000, immutable
    /*
      X-Frame-Options: DENY
      Permissions-Policy: camera=(), microphone=(), geolocation=()
  TXT

  def build
    hook :site, :post_write do
      File.write(site.in_dest_dir("_redirects"), redirects)
      File.write(site.in_dest_dir("_headers"), HEADERS)
    end
  end

  private

  # Exact paths only, every rule 301 (Cloudflare's default is 302).
  def redirects
    rules = EXPLORACIONES.flat_map do |name|
      ["/exploracion-#{name}", "/exploracion-#{name}/"].map { |from| [from, "/secuencia/"] }
    end

    nuevas = nuevas_por_numero
    nuevas.each do |numero, destino|
      rules << ["/images/caxitlan-#{numero}.webp", destino]
    end
    ACENTUADAS.each do |numero|
      destino = nuevas[numero] or next # not in the selection: no rule
      rules << ["/images/#{ERB::Util.url_encode("caxitlán")}-#{numero}.webp", destino]
    end
    if (cover = nuevas[:cover])
      rules << ["/images/caxitlan-cover.jpg", cover]
    end

    rules.map { |from, to| "#{from} #{to} 301" }.join("\n") + "\n"
  end

  # Old photo number → its new largest file, for photos in the selection.
  def nuevas_por_numero
    manifest = site.data.imagenes || {}
    site.data.fotografias.each_with_object({}) do |foto, map|
      entry = manifest[foto["id"]] or next
      largest = entry.dig("sizes", "sequence")&.last or next
      numero = foto["original"].to_s[/\d+\z/]&.to_i or next
      map[numero] = "/images/fotos/#{largest["webp"]}"
      map[:cover] ||= "/images/fotos/#{entry.dig("og", "src")}" if entry["og"]
    end
  end
end
