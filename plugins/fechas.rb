# frozen_string_literal: true

require "date"

# Dates written out in Spanish or English, shared by the template helpers
# (Builders::ExposicionHelpers) and the share-card task (lib/tasks/tarjetas.rake),
# so a page and its card always say the same thing.
module Fechas
  MESES = {
    es: %w[enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre],
    en: %w[January February March April May June July August September October November December]
  }.freeze
  MESES_CORTOS = {
    es: %w[ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV DIC],
    en: %w[JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC]
  }.freeze

  module_function

  def inicio(exposicion)
    Date.parse(exposicion["fecha_inicio"].to_s)
  end

  # fecha_fin is a month ("2026-12"); the show counts as open through its last day.
  def fin(exposicion)
    year, month = exposicion["fecha_fin"].to_s.split("-").map(&:to_i)
    Date.new(year, month, -1)
  end

  # "9 de octubre a diciembre de 2026" / "October 9 to December 2026"
  def rango(exposicion, locale)
    desde = inicio(exposicion)
    hasta = fin(exposicion)
    meses = MESES.fetch(locale.to_sym)
    if locale.to_sym == :es
      "#{desde.day} de #{meses[desde.month - 1]} a #{meses[hasta.month - 1]} de #{hasta.year}"
    else
      "#{meses[desde.month - 1]} #{desde.day} to #{meses[hasta.month - 1]} #{hasta.year}"
    end
  end

  def mes(fecha, locale)
    MESES.fetch(locale.to_sym)[fecha.month - 1]
  end

  # "9 de octubre" / "October 9"
  def dia_mes(fecha, locale)
    locale.to_sym == :es ? "#{fecha.day} de #{mes(fecha, locale)}" : "#{mes(fecha, locale)} #{fecha.day}"
  end

  # "8 OCT", or "22 SEP – 27 OCT" with an end date
  def corta(fecha, locale, hasta = nil)
    cortos = MESES_CORTOS.fetch(locale.to_sym)
    format_day = ->(d) { "#{d.day} #{cortos[d.month - 1]}" }
    hasta ? "#{format_day.(fecha)} – #{format_day.(hasta)}" : format_day.(fecha)
  end
end
