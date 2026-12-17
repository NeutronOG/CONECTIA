"use client"

import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  ArrowLeft,
  Upload,
  Shield,
  Crown,
  Star,
  FileText,
  MapPin,
  Camera,
  DollarSign,
  Home,
  User,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Calendar,
  Phone,
  Mail,
  MessageSquare,
  X,
  Plus,
  Eye,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight
} from "lucide-react"
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel"
import Link from "next/link"
import { supabase } from "@/lib/supabase/client"
import { CARACTERISTICAS_PROPIEDAD } from "@/lib/caracteristicas"
import { ESTADOS_MX } from "@/lib/mexico"
import { SelectorUbicacion } from "@/components/mapa"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { useLanguage } from "@/lib/i18n"
import { PUBLIC_PROPERTY_CATEGORIES } from "@/lib/property-categories"
import { translatePropertyValue } from "@/lib/i18n/property-localization"

export default function PropietariosPage() {
  const { language, t } = useLanguage()
  const l = (es: string, en: string) => language === 'en' ? en : es
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submissionSuccess, setSubmissionSuccess] = useState(false)
  const [submissionId, setSubmissionId] = useState<string>('')
  const [neighborhoodOpen, setNeighborhoodOpen] = useState(false)
  const [neighborhoodQuery, setNeighborhoodQuery] = useState('')
  const [zones, setZones] = useState<string[]>([])
  const [placesSuggestions, setPlacesSuggestions] = useState<string[]>([])
  const [formData, setFormData] = useState({
    titulo: '',
    propertyType: '',
    categoria: '',
    bedrooms: '',
    bathrooms: '',
    area: '',
    areaConstruccion: '',
    frente: '',
    fondo: '',
    address: '',
    city: '',
    estado: '',
    latitud: undefined as number | undefined,
    longitud: undefined as number | undefined,
    neighborhood: '',
    postalCode: '',
    askingPrice: '',
    tipoConsulta: '',
    urgency: '',
    description: '',
    gravamen: '',
    amenities: [] as string[],
    actividadesRecreativas: [] as string[],
    caracteristicasEspeciales: [] as string[],
    photos: [] as File[],
    ownerName: '',
    phone: '',
    email: '',
    preferredContact: '',
    promocion: '',
    promocionPersonalizada: '',
    exclusivity: false,
    nonExclusivity: false,
    terms: false,
    privacy: false
  })
  const [uploadedPhotos, setUploadedPhotos] = useState<File[]>([])
  const [priceEstimate, setPriceEstimate] = useState<number | null>(null)

  const totalSteps = 5
  const progress = (currentStep / totalSteps) * 100

  useEffect(() => {
    if (!neighborhoodOpen) return
    if (zones.length > 0) return

    let cancelled = false

    ;(async () => {
      try {
        const res = await fetch('/api/zones', { cache: 'no-store' })
        const json = await res.json()
        const list = Array.isArray(json?.zones) ? json.zones : []
        if (!cancelled) setZones(list)
      } catch {
        if (!cancelled) setZones([])
      }
    })()

    return () => {
      cancelled = true
    }
  }, [neighborhoodOpen, zones.length])

  useEffect(() => {
    if (!neighborhoodOpen) return
    const q = neighborhoodQuery.trim()

    if (q.length < 2) {
      setPlacesSuggestions([])
      return
    }

    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/places/autocomplete?input=${encodeURIComponent(q)}`, {
          cache: 'no-store',
        })
        const json = await res.json()
        const list = Array.isArray(json?.suggestions) ? json.suggestions : []
        setPlacesSuggestions(list)
      } catch {
        setPlacesSuggestions([])
      }
    }, 250)

    return () => clearTimeout(t)
  }, [neighborhoodOpen, neighborhoodQuery])

  const combinedNeighborhoodSuggestions = useMemo(() => {
    const q = neighborhoodQuery.trim().toLowerCase()
    const localFiltered = q
      ? zones.filter((z) => z.toLowerCase().includes(q))
      : zones

    const map = new Map<string, string>()

    for (const z of localFiltered) {
      const key = z.toLowerCase()
      if (!map.has(key)) map.set(key, z)
    }

    for (const z of placesSuggestions) {
      const key = z.toLowerCase()
      if (!map.has(key)) map.set(key, z)
    }

    return Array.from(map.values()).slice(0, 30)
  }, [neighborhoodQuery, placesSuggestions, zones])

  const amenitiesList = [
    'Alberca', 'Gimnasio', 'Área de juegos infantiles', 'Roof garden',
    'Asadores', 'Salón de eventos', 'Coworking', 'Seguridad / vigilancia',
    'Estacionamiento', 'Elevadores', 'Áreas verdes', 'Pet park',
    'Cancha deportiva', 'Guardería', 'Terraza', 'Acceso controlado',
    'Cámaras de vigilancia', 'WIFI en áreas comunes', 'Cafetería'
  ]

  const propertyTypes = [
    'Casa', 'Casa en condominio', 'Residencia', 'Departamento', 'Penthouse', 'Loft', 'Dúplex', 'Villa',
    'Quinta', 'Cabaña', 'Rancho', 'Hacienda', 'Finca', 'Condominio', 'Terreno campestre', 'Históricos',
    'Terreno habitacional', 'Terreno comercial', 'Terreno industrial', 'Terreno agrícola', 'Terreno mixto',
    'Local comercial', 'Plaza comercial', 'Oficina', 'Consultorio', 'Edificio comercial', 'Edificio mixto',
    'Hotel', 'Hospital', 'Clínica', 'Centro médico', 'Restaurante', 'Salón de eventos', 'Nave industrial',
    'Bodega industrial', 'Bodega comercial', 'Parque industrial', 'Patio de maniobras', 'Complejo habitacional',
    'Centro de negocios', 'Granja', 'Motel'
  ]

  const actividadesRecreativasList = [
    'Clases de yoga', 'Torneos deportivos', 'Talleres', 'Eventos sociales',
    'Actividades infantiles', 'Cine al aire libre', 'Clases de baile',
    'Activaciones comunitarias', 'Manualidades', 'Convivencia'
  ]

  const handleAmenityToggle = (amenity: string) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter(a => a !== amenity)
        : [...prev.amenities, amenity]
    }))
  }

  const handleActividadRecreativaToggle = (actividad: string) => {
    setFormData(prev => ({
      ...prev,
      actividadesRecreativas: prev.actividadesRecreativas.includes(actividad)
        ? prev.actividadesRecreativas.filter(a => a !== actividad)
        : [...prev.actividadesRecreativas, actividad]
    }))
  }

  const handleCaracteristicaToggle = (caracteristica: string) => {
    setFormData(prev => ({
      ...prev,
      caracteristicasEspeciales: prev.caracteristicasEspeciales.includes(caracteristica)
        ? prev.caracteristicasEspeciales.filter(c => c !== caracteristica)
        : [...prev.caracteristicasEspeciales, caracteristica]
    }))
  }

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    setUploadedPhotos(prev => {
      const combined = [...prev, ...files as File[]]
      if (combined.length > 30) {
        alert(t('propietarios.maxPhotos'))
        return combined.slice(0, 30)
      }
      return combined
    })
  }

  const removePhoto = (index: number) => {
    setUploadedPhotos(prev => prev.filter((_, i) => i !== index))
  }

  const calculateEstimateFor = (area: string, neighborhood: string) => {
    const basePrice = parseInt(area) * 45000 // Precio base por m²
    const locationMultiplier = neighborhood.toLowerCase().includes('polanco') ? 1.8 :
                              neighborhood.toLowerCase().includes('santa fe') ? 1.6 :
                              neighborhood.toLowerCase().includes('roma') ? 1.4 : 1.2
    const estimate = basePrice * locationMultiplier
    setPriceEstimate(estimate)
  }

  const calculateEstimate = () => {
    // Simulación de cálculo de precio estimado
    if (formData.area && formData.neighborhood) {
      calculateEstimateFor(formData.area, formData.neighborhood)
    }
  }

  const nextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1)
    }
  }

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleSubmit = async () => {
    // Validar campos requeridos
    if (!formData.propertyType || !formData.area || !formData.bedrooms || !formData.bathrooms) {
      toast.error(t('propietarios.errors.propertyRequired'))
      return
    }

    if (!formData.categoria) {
      toast.error(l('Selecciona una categoría para tu propiedad', 'Select a category for your property'))
      return
    }

    if (!formData.address || !formData.city || !formData.estado || !formData.neighborhood) {
      toast.error(t('propietarios.errors.locationRequired'))
      return
    }

    if (!formData.askingPrice || !formData.description) {
      toast.error(t('propietarios.errors.priceDescriptionRequired'))
      return
    }

    if (!formData.ownerName || !formData.phone || !formData.email) {
      toast.error(t('propietarios.errors.contactRequired'))
      return
    }

    if ((!formData.exclusivity && !formData.nonExclusivity) || !formData.terms || !formData.privacy) {
      toast.error(t('propietarios.errors.termsRequired'))
      return
    }

    setIsSubmitting(true)

    try {
      const datos = {
        titulo: formData.titulo || undefined,
        propertyType: formData.propertyType,
        categoria: formData.categoria,
        bedrooms: formData.bedrooms,
        bathrooms: formData.bathrooms,
        area: formData.area,
        areaConstruccion: formData.areaConstruccion || undefined,
        frente: formData.frente || undefined,
        fondo: formData.fondo || undefined,
        address: formData.address,
        city: formData.city,
        estado: formData.estado,
        latitud: formData.latitud,
        longitud: formData.longitud,
        neighborhood: formData.neighborhood,
        postalCode: formData.postalCode,
        askingPrice: formData.askingPrice,
        tipoConsulta: formData.tipoConsulta || undefined,
        urgency: formData.urgency,
        description: formData.description,
        gravamen: formData.gravamen || undefined,
        amenities: formData.amenities,
        actividadesRecreativas: formData.actividadesRecreativas || undefined,
        caracteristicasEspeciales: formData.caracteristicasEspeciales || undefined,
        ownerName: formData.ownerName,
        phone: formData.phone,
        email: formData.email,
        preferredContact: formData.preferredContact,
        promocion: formData.promocion && formData.promocion !== 'ninguna' ? formData.promocion : undefined,
        promocionPersonalizada: formData.promocion === 'personalizada' ? formData.promocionPersonalizada : undefined,
        exclusivity: formData.exclusivity,
        terms: formData.terms,
        privacy: formData.privacy,
        estimatedValue: priceEstimate || undefined
      }

      // Las fotos se suben directo al almacenamiento con una URL firmada de un solo uso
      const fotos: string[] = []
      for (const foto of uploadedPhotos) {
        const firma = await fetch('/api/propietarios/fotos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contentType: foto.type }),
        })
        const subida = await firma.json()
        if (!firma.ok) throw new Error(subida.error)
        const { error } = await supabase.storage.from('propiedades').uploadToSignedUrl(subida.path, subida.token, foto, { contentType: foto.type })
        if (error) throw new Error(error.message)
        fotos.push(subida.url)
      }

      const res = await fetch('/api/propietarios/solicitudes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ datos, fotos }),
      })
      const submission = await res.json()
      if (!res.ok) throw new Error(submission.error)

      setSubmissionId(submission.id)
      setSubmissionSuccess(true)

      toast.success(t('propietarios.success.toast'), {
        description: t('propietarios.success.toastDesc')
      })

    } catch (error) {
      console.error('Error submitting form:', error)
      toast.error(t('propietarios.errors.submit'), {
        description: error instanceof Error && error.message ? error.message : t('propietarios.errors.tryAgain')
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Pantalla de éxito
  if (submissionSuccess) {
    return (
      <div className="min-h-screen bg-conectia-secondary transition-colors duration-500 pt-20 flex items-center justify-center px-6">
        <Card className="max-w-2xl w-full border-0 shadow-2xl">
          <CardContent className="p-12 text-center">
            <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="h-12 w-12 text-[#17313A] dark:text-white" />
            </div>

            <h1 className="font-serif text-3xl font-bold text-[#17313A] dark:text-[#17313A] dark:text-white mb-4">
              {t('propietarios.success.title')}
            </h1>

            <p className="text-lg text-[#4A4F57] dark:text-[#B0ACA6] mb-6">
              {t('propietarios.success.message')}
            </p>

            <div className="bg-conectia-gold/10 border border-conectia-gold/20 rounded-xl p-6 mb-8">
              <div className="flex items-center justify-center mb-4">
                <FileText className="h-6 w-6 text-conectia-gold mr-2" />
                <h3 className="font-semibold text-conectia-gold">{t('propietarios.success.idLabel')}</h3>
              </div>
              <p className="text-2xl font-mono font-bold text-[#17313A] dark:text-white">
                {submissionId}
              </p>
              <p className="text-sm text-[#4A4F57] dark:text-[#B0ACA6] mt-2">
                {t('propietarios.success.idHint')}
              </p>
            </div>

            <div className="space-y-4 text-left mb-8">
              <div className="flex items-start space-x-3">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#17313A] dark:text-white">{t('propietarios.success.benefits.contact.title')}</p>
                  <p className="text-sm text-[#4A4F57] dark:text-[#B0ACA6]">{t('propietarios.success.benefits.contact.desc')}</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#17313A] dark:text-white">{t('propietarios.success.benefits.valuation.title')}</p>
                  <p className="text-sm text-[#4A4F57] dark:text-[#B0ACA6]">{t('propietarios.success.benefits.valuation.desc')}</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#17313A] dark:text-white">{t('propietarios.success.benefits.marketing.title')}</p>
                  <p className="text-sm text-[#4A4F57] dark:text-[#B0ACA6]">{t('propietarios.success.benefits.marketing.desc')}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                onClick={() => router.push('/')}
                className="bg-[var(--conectia-arcilla)] hover:bg-[var(--conectia-arcilla-hover)] text-[#17313A]"
              >
                {t('propietarios.success.homeButton')}
              </Button>
              <Button
                onClick={() => router.push('/propiedades')}
                variant="outline"
                className="border-conectia-gold text-[#17313A] hover:bg-conectia-gold/10"
              >
                {t('propietarios.success.propertiesButton')}
              </Button>
            </div>

          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F6F2EE] dark:bg-[#0F2027] transition-colors duration-500 pt-20">

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Progress Header */}
        <div className="mb-10">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--conectia-arcilla)]/10 border border-[var(--conectia-arcilla)]/30 mb-4">
              <Crown className="h-4 w-4 text-[var(--conectia-arcilla)]" strokeWidth={1.55} />
              <span className="font-serif text-sm font-semibold uppercase tracking-[0.28em] text-[#17313A] dark:text-[#EAE4DD]">{t('common.appName')}</span>
            </div>
            <h1 className="font-serif text-4xl md:text-5xl font-black text-[#17313A] dark:text-[#17313A] dark:text-white mb-3">
              {t('propietarios.title')}
            </h1>
            <p className="text-lg text-[#4A4F57] dark:text-[#4A4F57] dark:text-[#B0ACA6] max-w-2xl mx-auto">
              {t('propietarios.subtitle')}
            </p>
          </div>

          {/* Progress Bar */}
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-[var(--conectia-arcilla)]">{t('propietarios.progress')}</span>
              <span className="text-sm font-medium text-[var(--conectia-arcilla)]">{Math.round(progress)}%</span>
            </div>
            <div className="h-1.5 bg-[#17313A]/10 dark:bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[var(--conectia-arcilla)] to-[var(--conectia-arcilla-soft)] rounded-full transition-all duration-700 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Step Indicators */}
            <div className="flex justify-between mt-6">
              {[1, 2, 3, 4, 5].map((step) => (
                <div key={step} className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                    step < currentStep
                      ? 'bg-[var(--conectia-arcilla)] text-[#0F2027] shadow-lg shadow-[var(--conectia-arcilla)]/30'
                      : step === currentStep
                        ? 'bg-[var(--conectia-arcilla)]/20 text-[var(--conectia-arcilla)] border-2 border-[var(--conectia-arcilla)] shadow-lg shadow-[var(--conectia-arcilla)]/20'
                        : 'bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 text-[#4A4F57] border border-[#17313A]/10 dark:border-[#17313A]/10 dark:border-white/10'
                  }`}>
                    {step < currentStep ? <CheckCircle className="h-5 w-5" /> : step}
                  </div>
                  <span className={`text-xs mt-2 font-medium ${
                    step <= currentStep ? 'text-[var(--conectia-arcilla)]' : 'text-[#4A4F57]'
                  }`}>
                    {step === 1 && t('propietarios.steps.property')}
                    {step === 2 && t('propietarios.steps.location')}
                    {step === 3 && t('propietarios.steps.details')}
                    {step === 4 && t('propietarios.steps.photos')}
                    {step === 5 && t('propietarios.steps.contact')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Benefits Carousel */}
        <Carousel
          opts={{ align: 'start', loop: true }}
          className="mb-10"
        >
          <CarouselContent className="-ml-3">
            {[
              { icon: Shield, title: t('propietarios.benefits.exclusivity.title'), desc: t('propietarios.benefits.exclusivity.desc') },
              { icon: TrendingUp, title: t('propietarios.benefits.valuation.title'), desc: t('propietarios.benefits.valuation.desc') },
              { icon: Star, title: t('propietarios.benefits.marketing.title'), desc: t('propietarios.benefits.marketing.desc') },
              { icon: Calendar, title: t('propietarios.benefits.speed.title'), desc: t('propietarios.benefits.speed.desc') },
            ].map((item, i) => (
              <CarouselItem key={i} className="pl-3 basis-3/4 sm:basis-1/2 md:basis-1/4">
                <div className="group relative p-5 text-center h-full rounded-2xl bg-[#17313A]/[0.03] dark:bg-white/[0.03] backdrop-blur-md border border-[#17313A]/10 dark:border-[#17313A]/10 dark:border-white/10 hover:bg-[#17313A]/[0.06] dark:hover:bg-white/[0.06] hover:border-[var(--conectia-arcilla)]/30 transition-all duration-500">
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[var(--conectia-arcilla)]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className="relative">
                    <div className="w-12 h-12 rounded-xl bg-[var(--conectia-arcilla)]/10 flex items-center justify-center mx-auto mb-3 group-hover:bg-[var(--conectia-arcilla)]/20 transition-colors">
                      <item.icon className="h-5 w-5 text-[var(--conectia-arcilla)]" />
                    </div>
                    <h3 className="font-semibold text-sm text-[#17313A] dark:text-[#17313A] dark:text-white mb-1">{item.title}</h3>
                    <p className="text-xs text-[#4A4F57] dark:text-[#4A4F57] dark:text-[#B0ACA6]">{item.desc}</p>
                  </div>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="-left-3 sm:-left-4 bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/10 dark:border-[#17313A]/10 dark:border-white/10 text-[#17313A] dark:text-[#17313A] dark:text-white hover:bg-[var(--conectia-arcilla)]/20 hover:border-[var(--conectia-arcilla)]/30" />
          <CarouselNext className="-right-3 sm:-right-4 bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/10 dark:border-[#17313A]/10 dark:border-white/10 text-[#17313A] dark:text-[#17313A] dark:text-white hover:bg-[var(--conectia-arcilla)]/20 hover:border-[var(--conectia-arcilla)]/30" />
        </Carousel>

        {/* Multi-Step Form */}
        <Card className="border-0 shadow-2xl overflow-hidden bg-[#EAE4DD]/50 dark:bg-[#17313A]/50 backdrop-blur-sm border border-[#17313A]/5 dark:border-[#17313A]/5 dark:border-white/5">
          {/* Step 1: Property Information */}
          {currentStep === 1 && (
            <div className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-conectia-gold rounded-full flex items-center justify-center mr-4">
                  <Home className="h-6 w-6 text-white dark:text-[#17313A]" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#17313A] dark:text-white">
                    {l('Información de la propiedad', 'Property information')}
                  </h2>
                  <p className="text-[#4A4F57] dark:text-[#4A4F57] dark:text-[#B0ACA6]">{l('Cuéntanos sobre tu propiedad exclusiva', 'Tell us about your exceptional property')}</p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="md:col-span-2 space-y-2">
                  <Label htmlFor="titulo" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                    {l('Título de la propiedad *', 'Property title *')}
                  </Label>
                  <Input
                    id="titulo"
                    placeholder={l('Ej: Casa en coto Lomas del Moral', 'e.g. Home in Lomas del Moral')}
                    value={formData.titulo}
                    onChange={(e) => setFormData(prev => ({...prev, titulo: e.target.value}))}
                    className="bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="property-type" className="text-sm font-medium text-[#17313A] dark:text-[#17313A] dark:text-[#EAE4DD]">
                    {l('Tipo de propiedad *', 'Property type *')}
                  </Label>
                  <Select
                    value={formData.propertyType}
                    onValueChange={(value) => setFormData(prev => ({...prev, propertyType: value}))}
                  >
                    <SelectTrigger className="bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20">
                      <SelectValue placeholder={l('Selecciona el tipo', 'Select a property type')} />
                    </SelectTrigger>
                    <SelectContent>
                      {propertyTypes.map(type => <SelectItem key={type} value={type}>{translatePropertyValue(type, language)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="categoria" className="text-sm font-medium text-[#17313A] dark:text-[#17313A] dark:text-[#EAE4DD]">
                    {l('Categoría *', 'Category *')}
                  </Label>
                  <Select
                    value={formData.categoria}
                    onValueChange={(value) => setFormData(prev => ({...prev, categoria: value}))}
                  >
                    <SelectTrigger className="bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20">
                      <SelectValue placeholder={l('Selecciona la categoría', 'Select a category')} />
                    </SelectTrigger>
                    <SelectContent>
                      {PUBLIC_PROPERTY_CATEGORIES.map((category) => (
                        <SelectItem key={category.value} value={category.value}>{translatePropertyValue(category.label, language)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="area" className="text-sm font-medium text-[#17313A] dark:text-[#17313A] dark:text-[#EAE4DD]">
                    {l('Área total (m²) *', 'Total area (m²) *')}
                  </Label>
                  <Input
                    id="area"
                    placeholder={l('Ej: 450', 'e.g. 450')}
                    value={formData.area}
                    onChange={(e) => setFormData(prev => ({...prev, area: e.target.value}))}
                    onBlur={calculateEstimate}
                    className="bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="area-construccion" className="text-sm font-medium text-[#17313A] dark:text-[#17313A] dark:text-[#EAE4DD]">
                    {l('Área de construcción (m²)', 'Built area (m²)')}
                  </Label>
                  <Input
                    id="area-construccion"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={l('Ej: 350 (opcional)', 'e.g. 350 (optional)')}
                    value={formData.areaConstruccion}
                    onChange={(e) => setFormData(prev => ({ ...prev, areaConstruccion: e.target.value }))}
                    className="bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="frente" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                    {l('Frente (m)', 'Frontage (m)')}
                  </Label>
                  <Input
                    id="frente"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    placeholder={l('Ej: 12 (opcional)', 'e.g. 12 (optional)')}
                    value={formData.frente}
                    onChange={(e) => setFormData(prev => ({ ...prev, frente: e.target.value }))}
                    className="bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fondo" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                    {l('Fondo (m)', 'Depth (m)')}
                  </Label>
                  <Input
                    id="fondo"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    placeholder={l('Ej: 12 (opcional)', 'e.g. 12 (optional)')}
                    value={formData.fondo}
                    onChange={(e) => setFormData(prev => ({ ...prev, fondo: e.target.value }))}
                    className="bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bedrooms" className="text-sm font-medium text-[#17313A] dark:text-[#17313A] dark:text-[#EAE4DD]">
                    {l('Habitaciones *', 'Bedrooms *')}
                  </Label>
                  <Select
                    value={formData.bedrooms}
                    onValueChange={(value) => setFormData(prev => ({...prev, bedrooms: value}))}
                  >
                    <SelectTrigger className="bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20">
                      <SelectValue placeholder={l('Número de habitaciones', 'Number of bedrooms')} />
                    </SelectTrigger>
                    <SelectContent>
                      {[0,1,2,3,4,5,6].map(number => <SelectItem key={number} value={String(number)}>{number === 6 ? '6+' : number} {language === 'en' ? (number === 1 ? 'bedroom' : 'bedrooms') : (number === 1 ? 'habitación' : 'habitaciones')}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bathrooms" className="text-sm font-medium text-[#17313A] dark:text-[#17313A] dark:text-[#EAE4DD]">
                    {l('Baños *', 'Bathrooms *')}
                  </Label>
                  <Select
                    value={formData.bathrooms}
                    onValueChange={(value) => setFormData(prev => ({...prev, bathrooms: value}))}
                  >
                    <SelectTrigger className="bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20">
                      <SelectValue placeholder={l('Número de baños', 'Number of bathrooms')} />
                    </SelectTrigger>
                    <SelectContent>
                      {[0,1,2,3,4,5,6].map(number => <SelectItem key={number} value={String(number)}>{number === 6 ? '6+' : number} {language === 'en' ? (number === 1 ? 'bathroom' : 'bathrooms') : (number === 1 ? 'baño' : 'baños')}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Price Estimate */}
              {priceEstimate && (
                <div className="mt-6 p-4 bg-conectia-gold/10 rounded-lg border border-conectia-gold/20">
                  <div className="flex items-center mb-2">
                    <TrendingUp className="h-5 w-5 text-conectia-gold mr-2" />
                    <h3 className="font-semibold text-conectia-gold">{l('Valoración estimada por IA', 'AI-powered estimated value')}</h3>
                  </div>
                  <p className="text-2xl font-bold text-conectia-gold">
                    {new Intl.NumberFormat(language === 'en' ? 'en-US' : 'es-MX', {
                      style: 'currency',
                      currency: 'MXN',
                      minimumFractionDigits: 0
                    }).format(priceEstimate)}
                  </p>
                  <p className="text-sm text-[#4A4F57] dark:text-[#B0ACA6] mt-1">
                    {l('Estimación basada en ubicación y características similares', 'Estimate based on location and comparable property features')}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Location */}
          {currentStep === 2 && (
            <div className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-conectia-gold rounded-full flex items-center justify-center mr-4">
                  <MapPin className="h-6 w-6 text-white dark:text-[#17313A]" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#17313A] dark:text-white">
                    {l('Ubicación privilegiada', 'Prime location')}
                  </h2>
                  <p className="text-[#4A4F57] dark:text-[#B0ACA6]">{l('La ubicación es clave para maximizar el valor', 'Location is key to maximizing your property’s value')}</p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="md:col-span-2 space-y-2">
                  <Label htmlFor="address" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                    {l('Dirección completa *', 'Full address *')}
                  </Label>
                  <Input
                    id="address"
                    placeholder={l('Calle, número, colonia', 'Street, number, and neighborhood')}
                    value={formData.address}
                    onChange={(e) => setFormData(prev => ({...prev, address: e.target.value}))}
                    className="bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="neighborhood" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                    {l('Colonia/Zona *', 'Neighborhood/Area *')}
                  </Label>
                  <Popover open={neighborhoodOpen} onOpenChange={(open) => {
                    if (open) {
                      setNeighborhoodQuery(formData.neighborhood || '')
                    } else if (neighborhoodQuery.trim() && neighborhoodQuery.trim() !== formData.neighborhood) {
                      // Si escribió su colonia y cerró sin elegir, se queda con lo que escribió
                      const custom = neighborhoodQuery.trim()
                      setFormData(prev => ({ ...prev, neighborhood: custom }))
                      if (formData.area) calculateEstimateFor(formData.area, custom)
                    }
                    setNeighborhoodOpen(open)
                  }}>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        role="combobox"
                        aria-expanded={neighborhoodOpen}
                        className="w-full justify-between bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20 font-normal"
                      >
                        {formData.neighborhood ? formData.neighborhood : 'Selecciona la zona'}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      align="start"
                      className="w-[--radix-popover-trigger-width] p-0"
                    >
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder={l('Buscar zona...', 'Search for an area...')}
                          value={neighborhoodQuery}
                          onValueChange={setNeighborhoodQuery}
                        />
                        <CommandList>
                          <CommandEmpty>{l('No se encontró la zona.', 'No area found.')}</CommandEmpty>
                          <CommandGroup>
                            {neighborhoodQuery.trim().length > 0 && (
                              <CommandItem
                                key={`__custom__${neighborhoodQuery}`}
                                value={neighborhoodQuery}
                                onSelect={() => {
                                  const custom = neighborhoodQuery.trim()
                                  if (!custom) return
                                  setFormData(prev => ({ ...prev, neighborhood: custom }))
                                  setNeighborhoodOpen(false)
                                  if (formData.area) {
                                    calculateEstimateFor(formData.area, custom)
                                  }
                                }}
                              >
                                Usar "{neighborhoodQuery.trim()}"
                              </CommandItem>
                            )}

                            {combinedNeighborhoodSuggestions.map((zone) => (
                              <CommandItem
                                key={zone}
                                value={zone}
                                onSelect={() => {
                                  setFormData(prev => ({ ...prev, neighborhood: zone }))
                                  setNeighborhoodOpen(false)
                                  if (formData.area) {
                                    calculateEstimateFor(formData.area, zone)
                                  }
                                }}
                              >
                                <CheckCircle
                                  className={`h-4 w-4 mr-2 ${formData.neighborhood === zone ? 'opacity-100' : 'opacity-0'}`}
                                />
                                {zone}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="city" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                    {l('Ciudad *', 'City *')}
                  </Label>
                  <Input
                    id="city"
                    placeholder={l('Ej: León', 'e.g. León')}
                    value={formData.city}
                    onChange={(e) => setFormData(prev => ({...prev, city: e.target.value}))}
                    className="bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="estado" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                    {l('Estado *', 'State *')}
                  </Label>
                  <Select
                    value={formData.estado}
                    onValueChange={(value) => setFormData(prev => ({...prev, estado: value}))}
                  >
                    <SelectTrigger id="estado" className="bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20">
                      <SelectValue placeholder={l('Selecciona el estado', 'Select a state')} />
                    </SelectTrigger>
                    <SelectContent>
                      {ESTADOS_MX.map(estado => <SelectItem key={estado} value={estado}>{estado}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="postal-code" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                    {l('Código postal', 'Postal code')}
                  </Label>
                  <Input
                    id="postal-code"
                    placeholder={l('Ej: 11560', 'e.g. 11560')}
                    value={formData.postalCode}
                    onChange={(e) => setFormData(prev => ({...prev, postalCode: e.target.value}))}
                    className="bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20"
                  />
                </div>
              </div>

              <div className="mt-6 space-y-2">
                <Label className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                  {l('Ubicación en el mapa', 'Location on the map')}
                </Label>
                <SelectorUbicacion
                  latitud={formData.latitud}
                  longitud={formData.longitud}
                  direccion={[formData.address, formData.neighborhood, formData.city, formData.estado].filter(Boolean).join(', ')}
                  onCambio={(latitud, longitud) => setFormData(prev => ({ ...prev, latitud, longitud }))}
                />
              </div>
            </div>
          )}

          {/* Step 3: Details & Pricing */}
          {currentStep === 3 && (
            <div className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-conectia-gold rounded-full flex items-center justify-center mr-4">
                  <DollarSign className="h-6 w-6 text-white dark:text-[#17313A]" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#17313A] dark:text-white">
                    {l('Detalles y precio', 'Details and pricing')}
                  </h2>
                  <p className="text-[#4A4F57] dark:text-[#B0ACA6]">{l('Características que hacen única tu propiedad', 'The features that make your property stand out')}</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="asking-price" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                      {formData.tipoConsulta === 'rentar' ? l('Renta mensual (MXN) *', 'Monthly rent (MXN) *') : l('Precio solicitado (MXN) *', 'Asking price (MXN) *')}
                    </Label>
                    <Input
                      id="asking-price"
                      placeholder={formData.tipoConsulta === 'rentar' ? 'Ej: $35,000' : 'Ej: $15,000,000'}
                      value={formData.askingPrice}
                      onChange={(e) => setFormData(prev => ({...prev, askingPrice: e.target.value}))}
                      className="bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="urgency" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                      {l('Tiempo ideal de venta', 'Ideal selling timeframe')}
                    </Label>
                    <Select
                      value={formData.urgency}
                      onValueChange={(value) => setFormData(prev => ({...prev, urgency: value}))}
                    >
                      <SelectTrigger className="bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20">
                        <SelectValue placeholder={l('Selecciona tiempo ideal', 'Select a timeframe')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="urgent">{l('Menos de 3 meses', 'Under 3 months')}</SelectItem>
                        <SelectItem value="medium">{l('3-6 meses', '3–6 months')}</SelectItem>
                        <SelectItem value="flexible">{l('6-12 meses', '6–12 months')}</SelectItem>
                        <SelectItem value="patient">{l('Sin prisa, busco el mejor precio', 'No rush—I want the best price')}</SelectItem>
                        <SelectItem value="no_aplica">{l('No aplica (renta)', 'Not applicable (rental)')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tipo-consulta" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                      {l('Tipo de consulta', 'How can we help?')}
                    </Label>
                    <Select
                      value={formData.tipoConsulta}
                      onValueChange={(value) => setFormData(prev => ({
                        ...prev,
                        tipoConsulta: value,
                        // En renta el tiempo de venta no aplica
                        urgency: value === 'rentar' ? 'no_aplica' : prev.urgency === 'no_aplica' ? '' : prev.urgency,
                      }))}
                    >
                      <SelectTrigger className="bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20">
                        <SelectValue placeholder={l('Selecciona una opción', 'Select an option')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="vender">{l('Vender mi propiedad', 'Sell my property')}</SelectItem>
                        <SelectItem value="rentar">{l('Rentar mi propiedad', 'Rent out my property')}</SelectItem>
                        <SelectItem value="comprar">{l('Comprar propiedad', 'Buy a property')}</SelectItem>
                        <SelectItem value="general">{l('Consulta general', 'General inquiry')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="gravamen" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                      {l('Gravamen', 'Lien status')}
                    </Label>
                    <Select
                      value={formData.gravamen}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, gravamen: value }))}
                    >
                      <SelectTrigger className="bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20">
                        <SelectValue placeholder={l('Selecciona una opción', 'Select an option')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="no">{l('Sin gravamen', 'No lien')}</SelectItem>
                        <SelectItem value="si">{l('Con gravamen', 'Subject to a lien')}</SelectItem>
                        <SelectItem value="en_proceso">{l('En proceso de liberación', 'Lien release in progress')}</SelectItem>
                        <SelectItem value="desconocido">{l('Desconocido', 'Unknown')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="space-y-2">
                    <Label htmlFor="description" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                      {l('Descripción de la propiedad *', 'Property description *')}
                    </Label>
                    <Textarea
                      id="description"
                      placeholder={l('Describe las características especiales, acabados de lujo, vistas, etc.', 'Describe standout features, luxury finishes, views, and other details.')}
                      rows={4}
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({...prev, description: e.target.value}))}
                      className="bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                      {l('Características especiales', 'Special features')}
                    </Label>
                    <p className="text-xs text-[#4A4F57] mb-2">{l('Selecciona las características especiales de tu propiedad', 'Select your property’s special features')}</p>
                    <div className="grid grid-cols-2 gap-2">
                      {CARACTERISTICAS_PROPIEDAD.map((caracteristica) => (
                        <div
                          key={caracteristica}
                          onClick={() => handleCaracteristicaToggle(caracteristica)}
                          className={`p-2 rounded-lg border cursor-pointer transition-all ${
                            formData.caracteristicasEspeciales?.includes(caracteristica)
                              ? 'border-[var(--conectia-arcilla)] bg-[var(--conectia-arcilla)]/15 text-[#17313A] dark:text-white font-semibold'
                              : 'border-[#17313A]/10 dark:border-white/10 hover:border-[var(--conectia-arcilla)]/50 text-[#17313A] dark:text-[#EAE4DD] hover:bg-[#17313A]/5 dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center space-x-2">
                            <div
                              className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                                formData.caracteristicasEspeciales?.includes(caracteristica)
                                  ? 'border-[var(--conectia-arcilla)] bg-[var(--conectia-arcilla)]'
                                  : 'border-[#17313A]/30 dark:border-white/30'
                              }`}
                            >
                              {formData.caracteristicasEspeciales?.includes(caracteristica) && (
                                <CheckCircle className="h-3 w-3 text-white dark:text-[#0F2027]" />
                              )}
                            </div>
                            <span className="text-sm">{translatePropertyValue(caracteristica, language)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                      {l('Actividades recreativas (opcional)', 'Recreational activities (optional)')}
                    </Label>
                    <p className="text-xs text-[#4A4F57] mb-2">{l('Selecciona las actividades que ofrece el desarrollo', 'Select the activities available in the development')}</p>
                    <div className="grid grid-cols-2 gap-2">
                      {actividadesRecreativasList.map((actividad) => (
                        <div
                          key={actividad}
                          onClick={() => handleActividadRecreativaToggle(actividad)}
                          className={`p-2 rounded-lg border cursor-pointer transition-all ${
                            formData.actividadesRecreativas.includes(actividad)
                              ? 'border-[var(--conectia-arcilla)] bg-[var(--conectia-arcilla)]/15 text-[#17313A] dark:text-white font-semibold'
                              : 'border-[#17313A]/10 dark:border-white/10 hover:border-[var(--conectia-arcilla)]/50 text-[#17313A] dark:text-[#EAE4DD] hover:bg-[#17313A]/5 dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center space-x-2">
                            <div
                              className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                                formData.actividadesRecreativas.includes(actividad)
                                  ? 'border-[var(--conectia-arcilla)] bg-[var(--conectia-arcilla)]'
                                  : 'border-[#17313A]/30 dark:border-white/30'
                              }`}
                            >
                              {formData.actividadesRecreativas.includes(actividad) && (
                                <CheckCircle className="h-3 w-3 text-white dark:text-[#0F2027]" />
                              )}
                            </div>
                            <span className="text-sm">{translatePropertyValue(actividad, language)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-sm font-semibold text-[#17313A] dark:text-[#EAE4DD]">{l('Amenidades del desarrollo', 'Development amenities')}</Label>
                  <p className="text-xs text-[#4A4F57] dark:text-[#B0ACA6]">{l('Selecciona las amenidades disponibles en el desarrollo o condominio', 'Select the amenities available in the development or condominium')}</p>
                  <div className="grid grid-cols-2 gap-2">
                {amenitiesList.map((amenity) => (
                  <div
                    key={amenity}
                    onClick={() => handleAmenityToggle(amenity)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      formData.amenities.includes(amenity)
                        ? 'border-[var(--conectia-arcilla)] bg-[var(--conectia-arcilla)]/15 text-[#17313A] dark:text-white font-semibold'
                        : 'border-[#17313A]/10 dark:border-white/10 hover:border-[var(--conectia-arcilla)]/50 text-[#17313A] dark:text-[#EAE4DD] hover:bg-[#17313A]/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <div
                        className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                          formData.amenities.includes(amenity)
                            ? 'border-[var(--conectia-arcilla)] bg-[var(--conectia-arcilla)]'
                            : 'border-[#17313A]/30 dark:border-white/30'
                        }`}
                      >
                        {formData.amenities.includes(amenity) && (
                          <CheckCircle className="h-3 w-3 text-white dark:text-[#0F2027]" />
                        )}
                      </div>
                      <span className="text-sm">{translatePropertyValue(amenity, language)}</span>
                    </div>
                  </div>
                ))}
                  </div>
                </div>

                {/* Promoción / Bono */}
                <div className="mt-8 p-6 bg-[#EAE4DD]/50 dark:bg-[#17313A]/50 rounded-xl border border-[var(--conectia-arcilla)]/30">
                  <div className="flex items-center mb-4">
                    <div className="w-10 h-10 bg-conectia-gold rounded-full flex items-center justify-center mr-3">
                      <Star className="h-5 w-5 text-white dark:text-[#17313A]" />
                    </div>
                    <div>
                      <h3 className="font-serif text-lg font-semibold text-[#17313A] dark:text-white">
                        {l('Promoción o bono especial', 'Special offer or incentive')}
                      </h3>
                      <p className="text-xs text-[#4A4F57]">{l('Agrega un incentivo para atraer más compradores', 'Add an incentive to attract more buyers')}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                        {l('Selecciona una promoción (opcional)', 'Select an offer (optional)')}
                      </Label>
                      <Select
                        value={formData.promocion}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, promocion: value, promocionPersonalizada: value === 'personalizada' ? prev.promocionPersonalizada : '' }))}
                      >
                        <SelectTrigger className="bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20">
                          <SelectValue placeholder={l('Sin promoción', 'No offer')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ninguna">{l('Sin promoción', 'No offer')}</SelectItem>
                          <SelectItem value="escrituras_gratis">{l('Escrituras gratis', 'Closing costs included')}</SelectItem>
                          <SelectItem value="meses_mantenimiento">{l('3 meses de mantenimiento gratis', '3 months of HOA fees included')}</SelectItem>
                          <SelectItem value="mudanza_gratis">{l('Mudanza incluida', 'Moving service included')}</SelectItem>
                          <SelectItem value="descuento_5">{l('5% de descuento por cierre rápido', '5% quick-close discount')}</SelectItem>
                          <SelectItem value="descuento_10">{l('10% de descuento por pago de contado', '10% cash-purchase discount')}</SelectItem>
                          <SelectItem value="amueblado">{l('Incluye mobiliario / amueblado', 'Furniture included')}</SelectItem>
                          <SelectItem value="remodelacion">{l('Remodelación incluida', 'Renovation included')}</SelectItem>
                          <SelectItem value="electrodomesticos">{l('Electrodomésticos incluidos', 'Appliances included')}</SelectItem>
                          <SelectItem value="estacionamiento_extra">{l('Estacionamiento extra sin costo', 'Complimentary extra parking space')}</SelectItem>
                          <SelectItem value="bodega_extra">{l('Bodega adicional incluida', 'Additional storage included')}</SelectItem>
                          <SelectItem value="comision_reducida">{l('Comisión reducida al comprador', 'Reduced buyer commission')}</SelectItem>
                          <SelectItem value="personalizada">{l('Otra promoción (personalizada)', 'Other offer (custom)')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {formData.promocion === 'personalizada' && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                          {l('Describe tu promoción personalizada', 'Describe your custom offer')}
                        </Label>
                        <Input
                          placeholder={l("Ej: Regalo de pantalla 65'' al cerrar trato", "e.g. 65-inch TV included at closing")}
                          value={formData.promocionPersonalizada}
                          onChange={(e) => setFormData(prev => ({ ...prev, promocionPersonalizada: e.target.value }))}
                          className="bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20"
                        />
                      </div>
                    )}

                    {formData.promocion && formData.promocion !== 'ninguna' && (
                      <div className="p-3 bg-conectia-gold/20 rounded-lg border border-conectia-gold/40">
                        <p className="text-xs text-[#4A4F57] dark:text-[#B0ACA6] mb-1">{l('Vista previa del bono en la publicación:', 'Listing incentive preview:')}</p>
                        <div className="inline-flex items-center gap-2 bg-gradient-to-r from-conectia-gold to-yellow-400 text-[#17313A] px-4 py-2 rounded-full text-sm font-bold shadow-md">
                          <Star className="h-4 w-4" />
                          {formData.promocion === 'escrituras_gratis' && 'Escrituras Gratis'}
                          {formData.promocion === 'meses_mantenimiento' && '3 Meses Mantenimiento Gratis'}
                          {formData.promocion === 'mudanza_gratis' && 'Mudanza Incluida'}
                          {formData.promocion === 'descuento_5' && '5% Descuento Cierre Rápido'}
                          {formData.promocion === 'descuento_10' && '10% Descuento Pago Contado'}
                          {formData.promocion === 'amueblado' && 'Incluye Mobiliario'}
                          {formData.promocion === 'remodelacion' && 'Remodelación Incluida'}
                          {formData.promocion === 'electrodomesticos' && 'Electrodomésticos Incluidos'}
                          {formData.promocion === 'estacionamiento_extra' && 'Estacionamiento Extra Gratis'}
                          {formData.promocion === 'bodega_extra' && 'Bodega Adicional Incluida'}
                          {formData.promocion === 'comision_reducida' && 'Comisión Reducida'}
                          {formData.promocion === 'personalizada' && (formData.promocionPersonalizada || 'Promoción Especial')}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Photos */}
          {currentStep === 4 && (
            <div className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-conectia-gold rounded-full flex items-center justify-center mr-4">
                  <Camera className="h-6 w-6 text-white dark:text-[#17313A]" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#17313A] dark:text-white">
                    {l('Fotografías profesionales', 'Professional photography')}
                  </h2>
                  <p className="text-[#4A4F57] dark:text-[#B0ACA6]">{l('Las imágenes son clave para atraer compradores', 'Strong imagery is essential for attracting buyers')}</p>
                </div>
              </div>

              <div className="space-y-6">
                {/* Upload Area */}
                <div className="border-2 border-dashed border-[var(--conectia-arcilla)]/30 rounded-xl p-8 text-center bg-[var(--conectia-arcilla)]/5">
                  <Camera className="h-16 w-16 text-conectia-gold mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-[#17313A] dark:text-[#17313A] dark:text-white mb-2">
                    {l('Sube las fotos de tu propiedad', 'Upload your property photos')}
                  </h3>
                  <p className="text-[#4A4F57] dark:text-[#B0ACA6] mb-4">
                    {l('Arrastra y suelta las imágenes o haz clic para seleccionar', 'Drag and drop images here, or click to select files')}
                  </p>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                    id="photo-upload"
                  />
                  <label htmlFor="photo-upload">
                    <Button
                      type="button"
                      className="bg-[var(--conectia-arcilla)] hover:bg-[var(--conectia-arcilla-hover)] text-[#17313A]"
                      asChild
                    >
                      <span>
                        <Upload className="h-4 w-4 mr-2" />
                        {l('Seleccionar fotos', 'Select photos')}
                      </span>
                    </Button>
                  </label>
                  <p className="text-xs text-[#4A4F57] mt-2">
                    {l('Máximo 30 fotos • JPG, PNG • Máximo 10MB por foto', 'Up to 30 photos • JPG or PNG • 10MB maximum per photo')}
                  </p>
                </div>

                {/* Photo Preview */}
                {uploadedPhotos.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-[#17313A] dark:text-[#17313A] dark:text-white mb-4">
                      {l('Fotos subidas', 'Uploaded photos')} ({uploadedPhotos.length})
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {uploadedPhotos.map((photo, index) => (
                        <div key={index} className="relative group">
                          <div className="aspect-square bg-conectia-secondary rounded-lg overflow-hidden">
                            <img
                              src={URL.createObjectURL(photo)}
                              alt={`${l('Foto', 'Photo')} ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removePhoto(index)}
                            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-[#17313A] dark:text-[#17313A] dark:text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Photo Tips */}
                <div className="bg-[#17313A]/50 border border-[var(--conectia-arcilla)]/20 rounded-xl p-4">
                  <h4 className="font-semibold text-[var(--conectia-arcilla)] mb-2">
                    💡 {l('Tips para mejores fotos', 'Tips for better photos')}
                  </h4>
                  <ul className="text-sm text-[#4A4F57] dark:text-[#B0ACA6] space-y-1">
                    <li>• {l('Toma fotos con buena iluminación natural', 'Use plenty of natural light')}</li>
                    <li>• {l('Incluye todas las habitaciones principales', 'Include every main room')}</li>
                    <li>• {l('Muestra las amenidades especiales', 'Showcase standout amenities')}</li>
                    <li>• {l('Captura las vistas panorámicas', 'Capture panoramic views')}</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Step 5: Contact & Agreement */}
          {currentStep === 5 && (
            <div className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-conectia-gold rounded-full flex items-center justify-center mr-4">
                  <User className="h-6 w-6 text-white dark:text-[#17313A]" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#17313A] dark:text-white">
                    {l('Información de contacto', 'Contact information')}
                  </h2>
                  <p className="text-[#4A4F57] dark:text-[#B0ACA6]">{l('Finaliza tu registro exclusivo', 'Complete your property submission')}</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="owner-name" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                      {l('Nombre completo *', 'Full name *')}
                    </Label>
                    <Input
                      id="owner-name"
                      placeholder={l('Tu nombre completo', 'Your full name')}
                      value={formData.ownerName}
                      onChange={(e) => setFormData(prev => ({...prev, ownerName: e.target.value}))}
                      className="bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                      {l('Teléfono *', 'Phone *')}
                    </Label>
                    <Input
                      id="phone"
                      placeholder="563-157-2468"
                      value={formData.phone}
                      onChange={(e) => setFormData(prev => ({...prev, phone: e.target.value}))}
                      className="bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                      {l('Correo electrónico *', 'Email address *')}
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder={l('tu@email.com', 'you@example.com')}
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({...prev, email: e.target.value}))}
                      className="bg-[#17313A]/5 dark:bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="preferred-contact" className="text-sm font-medium text-[#17313A] dark:text-[#EAE4DD]">
                      {l('Horario preferido', 'Preferred contact time')}
                    </Label>
                    <Select
                      value={formData.preferredContact}
                      onValueChange={(value) => setFormData(prev => ({...prev, preferredContact: value}))}
                    >
                      <SelectTrigger className="bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white placeholder:text-[#4A4F57] focus:border-[var(--conectia-arcilla)] focus:ring-[var(--conectia-arcilla)]/20">
                        <SelectValue placeholder={l('Selecciona horario', 'Select a time')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="morning">{l('Mañana (9:00 - 12:00)', 'Morning (9:00 a.m.–12:00 p.m.)')}</SelectItem>
                        <SelectItem value="afternoon">{l('Tarde (12:00 - 18:00)', 'Afternoon (12:00–6:00 p.m.)')}</SelectItem>
                        <SelectItem value="evening">{l('Noche (18:00 - 21:00)', 'Evening (6:00–9:00 p.m.)')}</SelectItem>
                        <SelectItem value="anytime">{l('Cualquier horario', 'Any time')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Agreement Section */}
                <div className="bg-gradient-to-br from-conectia-gold/5 to-transparent p-6 rounded-xl border border-conectia-gold/20">
                  <h3 className="font-serif text-xl font-semibold text-[#17313A] dark:text-[#17313A] dark:text-white mb-4">
                    {l('Tipo de acuerdo', 'Representation agreement')}
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                      <Checkbox
                        id="exclusivity"
                        checked={formData.exclusivity}
                        onCheckedChange={(checked) => {
                          setFormData(prev => ({...prev, exclusivity: checked as boolean, nonExclusivity: false}))
                        }}
                        className="mt-1 border-[#17313A]/40 dark:border-white/30 data-[state=checked]:bg-[var(--conectia-arcilla)] data-[state=checked]:border-[var(--conectia-arcilla)]"
                      />
                      <Label htmlFor="exclusivity" className="text-sm leading-relaxed">
                        <strong>{l('CON exclusividad (6 meses)', 'EXCLUSIVE representation (6 months)')}</strong> — {l('Maximiza el valor de tu propiedad con atención personalizada, marketing exclusivo y mejores resultados.', 'Maximize your property’s value through personal service, exclusive marketing, and stronger results.')}
                      </Label>
                    </div>
                    <div className="flex items-start space-x-3">
                      <Checkbox
                        id="nonExclusivity"
                        checked={formData.nonExclusivity}
                        onCheckedChange={(checked) => {
                          setFormData(prev => ({...prev, nonExclusivity: checked as boolean, exclusivity: false}))
                        }}
                        className="mt-1 border-[#17313A]/40 dark:border-white/30 data-[state=checked]:bg-[var(--conectia-arcilla)] data-[state=checked]:border-[var(--conectia-arcilla)]"
                      />
                      <Label htmlFor="nonExclusivity" className="text-sm leading-relaxed">
                        <strong>{l('SIN exclusividad', 'NON-EXCLUSIVE representation')}</strong> — {l('Flexibilidad total para trabajar con múltiples agentes.', 'Full flexibility to work with multiple agents.')}
                      </Label>
                    </div>
                    <div className="flex items-start space-x-3">
                      <Checkbox
                        id="terms"
                        checked={formData.terms}
                        onCheckedChange={(checked) => setFormData(prev => ({...prev, terms: checked as boolean}))}
                        className="mt-1 border-[#17313A]/40 dark:border-white/30 data-[state=checked]:bg-[var(--conectia-arcilla)] data-[state=checked]:border-[var(--conectia-arcilla)]"
                      />
                      <Label htmlFor="terms" className="text-sm leading-relaxed">
                        {l('Acepto los', 'I accept the')}{' '}
                        <Link href="/legal/terminos-condiciones" target="_blank" className="font-bold text-[var(--conectia-arcilla)] hover:underline">{l('términos y condiciones', 'terms and conditions')}</Link>{' '}
                        {l('del servicio de CONECTIA, incluyendo la comisión competitiva del 4% sobre el precio final de venta.', 'of CONECTIA’s service, including the competitive 4% commission on the final sale price.')}
                      </Label>
                    </div>
                    <div className="flex items-start space-x-3">
                      <Checkbox
                        id="privacy"
                        checked={formData.privacy}
                        onCheckedChange={(checked) => setFormData(prev => ({...prev, privacy: checked as boolean}))}
                        className="mt-1 border-[#17313A]/40 dark:border-white/30 data-[state=checked]:bg-[var(--conectia-arcilla)] data-[state=checked]:border-[var(--conectia-arcilla)]"
                      />
                      <Label htmlFor="privacy" className="text-sm leading-relaxed">
                        {l('Autorizo el tratamiento de mis datos conforme al', 'I authorize the processing of my personal data in accordance with CONECTIA’s')}{' '}
                        <Link href="/legal/aviso-privacidad-integral" target="_blank" className="font-bold text-[var(--conectia-arcilla)] hover:underline">{l('Aviso de Privacidad Integral', 'Comprehensive Privacy Notice')}</Link>{' '}
                        {l('de CONECTIA para fines de comercialización de mi propiedad.', 'for the purpose of marketing my property.')}
                      </Label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="px-8 py-6 bg-[#EAE4DD]/80 dark:bg-[#0F2027]/80 border-t border-[#17313A]/5 dark:border-white/5">
            <div className="flex justify-between items-center">
              <Button
                type="button"
                variant="outline"
                onClick={prevStep}
                disabled={currentStep === 1}
                className="bg-[#17313A]/5 dark:bg-white/5 border-[#17313A]/20 dark:border-white/20 text-[#17313A] dark:text-[#17313A] dark:text-white hover:border-[var(--conectia-arcilla)] hover:text-[#17313A] dark:text-white"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                {l('Anterior', 'Back')}
              </Button>

              <div className="flex items-center space-x-4">
                {currentStep < totalSteps ? (
                  <Button
                    type="button"
                    onClick={nextStep}
                    className="bg-[var(--conectia-arcilla)] hover:bg-[var(--conectia-arcilla-hover)] text-[#17313A] px-8"
                  >
                    {l('Continuar', 'Continue')}
                    <ArrowLeft className="h-4 w-4 ml-2 rotate-180" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={handleSubmit}
                    disabled={(!formData.exclusivity && !formData.nonExclusivity) || !formData.terms || !formData.privacy || isSubmitting}
                    className="bg-[var(--conectia-arcilla)] hover:bg-[var(--conectia-arcilla-hover)] text-[#17313A] px-8 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-black mr-2" />
                        {l('Enviando...', 'Submitting...')}
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        {l('Registrar propiedad exclusiva', 'Submit property')}
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>

            {currentStep === totalSteps && (
              <p className="text-sm text-[#4A4F57] mt-4 text-center">
                🚀 {l('Un especialista de CONECTIA se pondrá en contacto contigo en las próximas 2 horas', 'A CONECTIA specialist will contact you within the next two hours')}
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
