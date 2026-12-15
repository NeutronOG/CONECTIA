"use client"

import { useState, useEffect } from "react"
import { trackPropertyView, startInteractionTimer } from "@/lib/property-analytics"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { 
  MapPin, Bed, Bath, Square, Heart, Phone, Mail,
  Car, Wifi, Shield, TreePine, Waves, Dumbbell, ChefHat, Wind, Sun, Camera, Play,
  ArrowLeft, ArrowRight, Maximize, X, Loader2, Users
} from "lucide-react"
import Link from "next/link"
import { WishlistButton } from "@/components/wishlist-button"
import { ShareButton } from "@/components/share-button"
import type { Propiedad } from "@/data/propiedades"
import { usePropertyStatic } from "@/hooks/use-properties-static"
import { useLanguage } from "@/lib/i18n"
import { useCurrency } from "@/lib/currency-provider"
import { translatePropertyList, translatePropertyTitle, translatePropertyValue } from "@/lib/i18n/property-localization"
import { formatPropertyLocation, isVideoUrl } from "@/lib/property-extra-fields"
import { Mapa } from "@/components/mapa"

interface PropertyDetailClientProps {
  propertyData: Propiedad | null
  propertyId: string
}

export function PropertyDetailClient({ propertyData: initialData, propertyId }: PropertyDetailClientProps) {
  const { language, t } = useLanguage()
  const { currency, rate, formatPrice } = useCurrency()
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [isImageFullscreen, setIsImageFullscreen] = useState(false)
  const [showAllThumbnails, setShowAllThumbnails] = useState(false)
  const [englishContent, setEnglishContent] = useState<{ title: string; description: string; features: string[] } | null>(null)
  
  const id = parseInt(propertyId, 10)
  const { property: propertyData, isLoading, error: loadError } = usePropertyStatic(id)

  // Track view and interaction time
  useEffect(() => {
    if (propertyData) {
      trackPropertyView(propertyData.id)
      const endTimer = startInteractionTimer(propertyData.id)
      return endTimer
    }
  }, [propertyData])

  useEffect(() => {
    if (language !== 'en' || !propertyData) {
      setEnglishContent(null)
      return
    }

    const controller = new AbortController()
    setEnglishContent({
      title: translatePropertyTitle(propertyData.titulo, language),
      description: propertyData.descripcion || '',
      features: translatePropertyList(propertyData.caracteristicas, language),
    })

    void fetch('/api/translate-property', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        id: propertyData.id,
        title: propertyData.titulo,
        description: propertyData.descripcion,
        features: propertyData.caracteristicas || [],
      }),
    })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (data?.title || data?.description || data?.features) {
          setEnglishContent({
            title: data.title || translatePropertyTitle(propertyData.titulo, language),
            description: data.description || propertyData.descripcion || '',
            features: Array.isArray(data.features) && data.features.length > 0
              ? data.features
              : translatePropertyList(propertyData.caracteristicas, language),
          })
        }
      })
      .catch(error => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        console.warn('Property translation unavailable:', error)
      })

    return () => controller.abort()
  }, [language, propertyData])

  useEffect(() => {
    if (!propertyData) return
    const title = englishContent?.title || translatePropertyTitle(propertyData.titulo, language)
    document.title = `${title} | CONECTIA`
  }, [englishContent?.title, language, propertyData])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-conectia-gold mx-auto mb-4" />
          <p className="text-gray-600">{t('properties.loading')}</p>
        </div>
      </div>
    )
  }

  if (loadError || !propertyData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{t('propertyDetail.error')}</p>
          <Link href="/propiedades">
            <Button>{t('propertyDetail.back')}</Button>
          </Link>
        </div>
      </div>
    )
  }

  const images = propertyData.galeria && propertyData.galeria.length > 0 
    ? propertyData.galeria 
    : [propertyData.imagen]

  const visibleThumbnails = showAllThumbnails ? images : images.slice(0, 3)
  const remainingCount = Math.max(0, images.length - 3)
  const localizedTitle = englishContent?.title || translatePropertyTitle(propertyData.titulo, language)
  const localizedDescription = englishContent?.description || propertyData.descripcion
  const localizedFeatures = englishContent?.features || translatePropertyList(propertyData.caracteristicas, language)
  const displayPrice = formatPrice(propertyData.precio, propertyData.precioTexto)
  const fullLocation = formatPropertyLocation(propertyData)
  const currentIsVideo = isVideoUrl(images[currentImageIndex])
  const furnishedLabels: Record<string, [string, string]> = {
    amueblado: ['Amueblado', 'Furnished'], semiamueblado: ['Semiamueblado', 'Semi-furnished'],
    sin_amueblar: ['Sin amueblar', 'Unfurnished'], no_aplica: ['No aplica', 'Not applicable'],
  }
  const es = language === 'es'

  const nextImage = () => setCurrentImageIndex((prev) => (prev + 1) % images.length)
  const prevImage = () => setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length)

  const amenityIcons: Record<string, React.ElementType> = {
    'Estacionamiento': Car, 'WiFi': Wifi, 'Seguridad 24/7': Shield, 'Jardín': TreePine,
    'Alberca': Waves, 'Gimnasio': Dumbbell, 'Cocina equipada': ChefHat,
    'Aire acondicionado': Wind, 'Terraza': Sun
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#0F2027] transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-28 pb-16">
        <Link href="/propiedades" className="inline-flex items-center text-[var(--conectia-arcilla)] hover:text-[var(--conectia-arcilla-deep)] mb-8 transition-colors text-sm font-medium">
          <ArrowLeft className="h-4 w-4 mr-2" />
          {t('propertyDetail.back')}
        </Link>

        <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-10 lg:gap-12">
          {/* Left column */}
          <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-3 py-1 rounded-full bg-[var(--conectia-arcilla)]/15 text-[var(--conectia-arcilla)] text-[10px] font-bold uppercase tracking-wider">{translatePropertyValue(propertyData.status, language)}</span>
                  <span className="px-3 py-1 rounded-full bg-[#F3F4F6] dark:bg-[#17313A]/30 text-[#6B7280] dark:text-[#B0ACA6] text-[10px] font-semibold uppercase tracking-wider">{translatePropertyValue(propertyData.tipo, language)}</span>
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#17313A] dark:text-[#EAE4DD] leading-tight">{localizedTitle}</h1>
                <div className="flex items-center gap-1.5 mt-3 text-[#6B7280] dark:text-[#B0ACA6]">
                  <MapPin className="h-4 w-4 text-[var(--conectia-arcilla)]" />
                  <span className="text-sm">{fullLocation}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <ShareButton title={localizedTitle} description={localizedDescription} url={`/propiedades/${propertyData.id}`} propertyId={propertyData.id} variant="outline" size="sm" propertyMeta={{ precioTexto: displayPrice, tipo: translatePropertyValue(propertyData.tipo, language), ubicacion: propertyData.ubicacion, habitaciones: propertyData.habitaciones, banos: propertyData.banos, areaTexto: propertyData.areaTexto }} />
                <WishlistButton property={{ id: String(propertyData.id), title: localizedTitle, price: propertyData.precioTexto, priceMxn: propertyData.precio, location: propertyData.ubicacion, image: propertyData.imagen, bedrooms: propertyData.habitaciones, bathrooms: propertyData.banos, area: propertyData.areaTexto }} />
              </div>
            </div>

            {/* Price */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.35em] text-[#9CA3AF] font-bold mb-2">{t('common.price')}</p>
              <p className="text-4xl sm:text-5xl font-black text-[var(--conectia-arcilla)]">{displayPrice}</p>
              {currency === 'USD' && rate && (
                <p className="mt-2 text-xs text-[#6B7280] dark:text-[#B0ACA6]">
                  {language === 'es' ? 'Conversión aproximada' : 'Approximate conversion'} · 1 USD = {rate.rate} MXN ({rate.date})
                </p>
              )}
            </div>

            {/* Main image — blob shape */}
            <div
              className="relative w-full aspect-[16/10] overflow-hidden shadow-2xl bg-[#F3F4F6] dark:bg-[#17313A]/20"
              style={{ borderRadius: '24px 96px 24px 96px' }}
            >
              {currentIsVideo ? (
                <video
                  key={images[currentImageIndex]}
                  src={images[currentImageIndex]}
                  className="w-full h-full object-contain bg-black"
                  controls
                  playsInline
                  preload="metadata"
                />
              ) : (
                <img
                  src={images[currentImageIndex]}
                  alt={localizedTitle}
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                />
              )}

              {images.length > 1 && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/90 dark:bg-[#17313A]/80 border border-[#E5E7EB] dark:border-white/10 hover:border-[var(--conectia-arcilla)]/40 rounded-full flex items-center justify-center text-[#17313A] dark:text-white transition-all z-10"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/90 dark:bg-[#17313A]/80 border border-[#E5E7EB] dark:border-white/10 hover:border-[var(--conectia-arcilla)]/40 rounded-full flex items-center justify-center text-[#17313A] dark:text-white transition-all z-10"
                  >
                    <ArrowRight className="h-5 w-5" />
                  </button>
                  {!currentIsVideo && <button
                    onClick={() => setIsImageFullscreen(true)}
                    className="absolute top-4 right-4 w-10 h-10 bg-white/90 dark:bg-[#17313A]/80 border border-[#E5E7EB] dark:border-white/10 rounded-full flex items-center justify-center text-[#17313A] dark:text-white transition-all z-10"
                  >
                    <Maximize className="h-5 w-5" />
                  </button>}
                  {propertyData.tourVirtual && (
                    <button
                      onClick={() => window.open(propertyData.tourVirtual, '_blank')}
                      className="absolute top-4 left-4 px-5 py-2.5 bg-[var(--conectia-arcilla)] hover:bg-[var(--conectia-arcilla-deep)] text-white rounded-full font-bold text-sm flex items-center gap-2 shadow-lg transition-all z-10"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      {t('propertyDetail.tour')}
                    </button>
                  )}
                  <div className="absolute bottom-5 right-5 bg-white/90 dark:bg-[#17313A]/80 border border-[#E5E7EB] dark:border-white/10 px-3 py-1.5 rounded-full text-xs font-bold text-[#17313A] dark:text-white">
                    {currentImageIndex + 1} / {images.length}
                  </div>
                </>
              )}
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {visibleThumbnails.map((src, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentImageIndex(i)}
                    className={`relative aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all ${
                      i === currentImageIndex ? 'border-[var(--conectia-arcilla)]' : 'border-transparent hover:border-[var(--conectia-arcilla)]/40'
                    }`}
                  >
                    {isVideoUrl(src) ? (
                      <>
                        <video src={src} className="w-full h-full object-cover bg-black" muted playsInline preload="metadata" />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                          <Play className="h-5 w-5 text-white fill-current" />
                        </span>
                      </>
                    ) : (
                      <img src={src} alt={`${localizedTitle} ${i + 1}`} className="w-full h-full object-cover" />
                    )}
                  </button>
                ))}
                {!showAllThumbnails && remainingCount > 0 && (
                  <button
                    onClick={() => setShowAllThumbnails(true)}
                    className="relative aspect-[4/3] rounded-xl overflow-hidden border-2 border-[var(--conectia-arcilla)] hover:border-[var(--conectia-arcilla)] bg-[var(--conectia-arcilla)] text-white flex flex-col items-center justify-center text-xs font-bold leading-tight"
                  >
                    <span>{t('common.seeMore')}</span>
                    <span>+{remainingCount}</span>
                  </button>
                )}
              </div>
            )}

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { icon: Bed, value: `${propertyData.habitaciones || 0} ${t('propertyDetail.bedroomsShort')}` },
                { icon: Bath, value: `${propertyData.banos || 0} ${t('propertyDetail.bathroomsShort')}` },
                { icon: Square, value: propertyData.areaTexto || '—' }
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 p-4 rounded-2xl border border-[#E5E7EB] dark:border-[#EAE4DD]/10 bg-white dark:bg-[#17313A]/10">
                  <div className="w-10 h-10 rounded-xl bg-[var(--conectia-arcilla)]/10 flex items-center justify-center">
                    <item.icon className="h-5 w-5 text-[var(--conectia-arcilla)]" />
                  </div>
                  <span className="text-sm font-bold text-[#17313A] dark:text-[#EAE4DD]">{item.value}</span>
                </div>
              ))}
            </div>

            {/* Info Cards */}
            <div className="space-y-6">
              {/* Descripción */}
              <div className="rounded-3xl border border-[#E5E7EB] dark:border-[#EAE4DD]/10 bg-white dark:bg-[#17313A]/10 p-6 sm:p-8">
                <h3 className="text-lg font-bold text-[#17313A] dark:text-[#EAE4DD] mb-4">{t('propertyDetail.about')}</h3>
                <p className="text-[#6B7280] dark:text-[#B0ACA6] leading-relaxed whitespace-pre-line">{localizedDescription || t('propertyDetail.noDescription')}</p>
                {propertyData.tourVirtual && (
                  <div className="pt-6 mt-6 border-t border-[#E5E7EB] dark:border-[#EAE4DD]/10">
                    <Button className="w-full bg-[var(--conectia-arcilla)] hover:bg-[var(--conectia-arcilla-deep)] text-white font-bold rounded-xl py-5" asChild>
                      <a href={propertyData.tourVirtual} target="_blank" rel="noopener noreferrer"><Play className="h-4 w-4 mr-2" />{t('propertyDetail.tour360')}</a>
                    </Button>
                  </div>
                )}
              </div>

              {/* Amenidades */}
              {localizedFeatures.length > 0 && (
                <div className="rounded-3xl border border-[#E5E7EB] dark:border-[#EAE4DD]/10 bg-white dark:bg-[#17313A]/10 p-6 sm:p-8">
                  <h3 className="text-lg font-bold text-[#17313A] dark:text-[#EAE4DD] mb-4">{t('propertyDetail.amenities')}</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {localizedFeatures.map((car, i) => {
                      const originalFeature = propertyData.caracteristicas?.[i] || car
                      const Icon = (amenityIcons[originalFeature] || Shield) as React.ComponentType<{ className?: string }>
                      return (
                        <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-[#F9FAFB] dark:bg-[#17313A]/20 border border-[#E5E7EB] dark:border-[#EAE4DD]/10">
                          <div className="w-9 h-9 rounded-lg bg-[var(--conectia-arcilla)]/10 flex items-center justify-center">
                            <Icon className="h-4 w-4 text-[var(--conectia-arcilla)]" />
                          </div>
                          <span className="text-xs font-medium text-[#17313A] dark:text-[#EAE4DD] leading-tight">{car}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Detalles */}
              <div className="rounded-3xl border border-[#E5E7EB] dark:border-[#EAE4DD]/10 bg-white dark:bg-[#17313A]/10 p-6 sm:p-8">
                <h3 className="text-lg font-bold text-[#17313A] dark:text-[#EAE4DD] mb-4">{t('propertyDetail.details')}</h3>
                <div className="space-y-3">
                  {[
                    { label: t('propertyDetail.propertyType'), value: translatePropertyValue(propertyData.detalles?.tipoPropiedad || propertyData.tipo, language) },
                    { label: t('propertyDetail.totalArea'), value: propertyData.areaTexto },
                    ...(propertyData.detalles?.areaTerreno ? [{ label: t('propertyDetail.landArea'), value: propertyData.detalles.areaTerreno }] : []),
                    ...((propertyData.antiguedad || propertyData.detalles?.antiguedad) ? [{ label: t('propertyDetail.age'), value: translatePropertyValue(propertyData.antiguedad || propertyData.detalles!.antiguedad, language) }] : []),
                    ...(propertyData.colonia ? [{ label: es ? 'Colonia / Zona' : 'Neighborhood', value: propertyData.colonia }] : []),
                    ...(propertyData.ciudad ? [{ label: es ? 'Ciudad' : 'City', value: propertyData.ciudad }] : []),
                    ...(propertyData.estado ? [{ label: es ? 'Estado' : 'State', value: propertyData.estado }] : []),
                    ...(propertyData.aceptaInfonavit ? [{ label: 'Infonavit', value: es ? 'Acepta crédito Infonavit' : 'Accepts Infonavit credit' }] : []),
                    ...(propertyData.frente ? [{ label: es ? 'Frente' : 'Frontage', value: `${propertyData.frente} m` }] : []),
                    ...(propertyData.fondo ? [{ label: es ? 'Fondo' : 'Depth', value: `${propertyData.fondo} m` }] : []),
                    ...(propertyData.amueblado && furnishedLabels[propertyData.amueblado] ? [{ label: es ? 'Amueblado' : 'Furnished', value: furnishedLabels[propertyData.amueblado][es ? 0 : 1] }] : []),
                    ...(propertyData.amenidades?.length ? [{ label: es ? 'Amenidades' : 'Amenities', value: translatePropertyList(propertyData.amenidades, language).join(', ') }] : []),
                    { label: t('propertyDetail.status'), value: translatePropertyValue(propertyData.status, language) },
                    { label: t('propertyDetail.category'), value: translatePropertyValue(propertyData.categoria.charAt(0).toUpperCase() + propertyData.categoria.slice(1), language) },
                    ...(propertyData.detalles?.publicado ? [{ label: t('propertyDetail.publishedDate'), value: propertyData.detalles.publicado }] : []),
                  ].map((item, i) => (
                    <div key={i} className="flex justify-between items-center py-3 border-b border-[#E5E7EB] dark:border-[#EAE4DD]/10 last:border-0">
                      <span className="text-[#6B7280] dark:text-[#B0ACA6] text-sm">{item.label}</span>
                      <span className="font-semibold text-[#17313A] dark:text-[#EAE4DD] text-sm text-right">{item.value}</span>
                    </div>
                  ))}
                </div>
                {propertyData.detalles && (
                  <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-[#E5E7EB] dark:border-[#EAE4DD]/10">
                    {[{ icon: Camera, label: t('propertyDetail.views'), value: propertyData.detalles.vistas?.toLocaleString() }, { icon: Heart, label: t('propertyDetail.favorites'), value: propertyData.detalles.favoritos?.toLocaleString() }].map((stat, i) => (
                      <div key={i} className="p-4 rounded-2xl bg-[#F9FAFB] dark:bg-[#17313A]/20 border border-[#E5E7EB] dark:border-[#EAE4DD]/10">
                        <div className="flex items-center gap-2 mb-2">
                          <stat.icon className="h-4 w-4 text-[var(--conectia-arcilla)]" />
                          <span className="text-xs text-[#6B7280] dark:text-[#B0ACA6] font-medium">{stat.label}</span>
                        </div>
                        <p className="text-2xl font-black text-[#17313A] dark:text-[#EAE4DD]">{stat.value || '0'}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Ubicación */}
              <div className="rounded-3xl border border-[#E5E7EB] dark:border-[#EAE4DD]/10 bg-white dark:bg-[#17313A]/10 p-6 sm:p-8">
                <h3 className="text-lg font-bold text-[#17313A] dark:text-[#EAE4DD] mb-4">{t('common.location')}</h3>
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#F9FAFB] dark:bg-[#17313A]/20 border border-[#E5E7EB] dark:border-[#EAE4DD]/10">
                  <MapPin className="h-5 w-5 text-[var(--conectia-arcilla)] mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#17313A] dark:text-[#EAE4DD]">{fullLocation}</p>
                    <p className="text-sm text-[#6B7280] dark:text-[#B0ACA6] mt-1">{t('propertyDetail.locationDesc')}</p>
                  </div>
                </div>
                {propertyData.latitud !== undefined && propertyData.longitud !== undefined && (
                  <div className="mt-4 overflow-hidden rounded-2xl border border-[#E5E7EB] dark:border-[#EAE4DD]/10" style={{ height: 320 }}>
                    <Mapa
                      altura={320}
                      puntos={[{ id: propertyData.id, latitud: propertyData.latitud, longitud: propertyData.longitud, titulo: propertyData.titulo }]}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right column — sticky */}
          <div className="lg:sticky lg:top-28 h-fit space-y-6">
            {/* Contact Card */}
            <div className="rounded-3xl border border-[#E5E7EB] dark:border-[#EAE4DD]/10 bg-white dark:bg-[#17313A]/10 p-6 shadow-lg">
              <h3 className="text-lg font-bold text-[#17313A] dark:text-[#EAE4DD] mb-5">{t('propertyDetail.contactAgent')}</h3>
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F9FAFB] dark:bg-[#17313A]/20 border border-[#E5E7EB] dark:border-[#EAE4DD]/10 mb-5">
                <Avatar className="h-12 w-12 border border-[var(--conectia-arcilla)]/30">
                  <AvatarImage src="/logoconectiaoficial.png" />
                  <AvatarFallback className="bg-[var(--conectia-arcilla)]/20 text-[var(--conectia-arcilla)] font-bold">CS</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-[#17313A] dark:text-[#EAE4DD] text-sm">{t('propertyDetail.agent')}</p>
                  <p className="text-xs text-[#6B7280] dark:text-[#B0ACA6]">{t('propertyDetail.agentRole')}</p>
                </div>
              </div>
              <div className="space-y-3">
                <Button variant="outline" className="w-full border-[#E5E7EB] dark:border-[#EAE4DD]/20 text-[#17313A] dark:text-[#EAE4DD] hover:border-[var(--conectia-arcilla)]/40 rounded-xl font-semibold py-5">
                  <Phone className="h-4 w-4 mr-2" />
                  {t('propertyDetail.call')}
                </Button>
                <Button variant="outline" className="w-full border-[#E5E7EB] dark:border-[#EAE4DD]/20 text-[#17313A] dark:text-[#EAE4DD] hover:border-[var(--conectia-arcilla)]/40 rounded-xl font-semibold py-5">
                  <Mail className="h-4 w-4 mr-2" />
                  {t('propertyDetail.email')}
                </Button>
              </div>
            </div>

            {/* Quick Info Card */}
            <div className="rounded-3xl border border-[#E5E7EB] dark:border-[#EAE4DD]/10 bg-white dark:bg-[#17313A]/10 p-6">
              <h4 className="text-sm font-bold text-[#17313A] dark:text-[#EAE4DD] uppercase tracking-wider mb-4">{t('propertyDetail.quickInfo')}</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#6B7280] dark:text-[#B0ACA6]">{t('propertyDetail.propertyId')}</span>
                  <span className="text-xs font-mono text-[var(--conectia-arcilla)]">#{propertyData.id}</span>
                </div>
                <div className="h-px bg-[#E5E7EB] dark:bg-[#EAE4DD]/10" />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#6B7280] dark:text-[#B0ACA6]">{t('propertyDetail.published')}</span>
                  <span className="text-xs text-[#17313A] dark:text-[#EAE4DD]">{propertyData.detalles?.publicado || t('propertyDetail.recently')}</span>
                </div>
                <div className="h-px bg-[#E5E7EB] dark:bg-[#EAE4DD]/10" />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#6B7280] dark:text-[#B0ACA6]">{t('propertyDetail.status')}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--conectia-arcilla)]/15 text-[var(--conectia-arcilla)] text-[10px] font-bold">{translatePropertyValue(propertyData.status, language)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isImageFullscreen && (
        <div className="fixed inset-0 z-50 bg-[#0F2027]/95 backdrop-blur-xl flex items-center justify-center">
          <button
            onClick={() => setIsImageFullscreen(false)}
            className="absolute top-4 right-4 w-11 h-11 bg-white/10 border border-white/20 hover:bg-[var(--conectia-arcilla)]/20 rounded-full flex items-center justify-center text-white transition-all z-10"
          >
            <X className="h-5 w-5" />
          </button>
          {currentIsVideo ? (
            <video src={images[currentImageIndex]} className="max-w-[95%] max-h-[90vh] rounded-2xl shadow-2xl" controls autoPlay playsInline />
          ) : (
            <img
              src={images[currentImageIndex]}
              alt={localizedTitle}
              className="max-w-[95%] max-h-[90vh] object-contain rounded-2xl shadow-2xl"
            />
          )}
          {images.length > 1 && (
            <>
              <button onClick={prevImage} className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/10 border border-white/20 hover:bg-[var(--conectia-arcilla)]/20 rounded-full flex items-center justify-center text-white transition-all">
                <ArrowLeft className="h-5 w-5" />
              </button>
              <button onClick={nextImage} className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/10 border border-white/20 hover:bg-[var(--conectia-arcilla)]/20 rounded-full flex items-center justify-center text-white transition-all">
                <ArrowRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
