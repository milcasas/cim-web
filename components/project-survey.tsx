"use client"

import * as Dialog from "@radix-ui/react-dialog"
import * as Select from "@radix-ui/react-select"
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, X } from "lucide-react"
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js"
import peruProvinces from "@/lib/peru-ubigeo.json"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, type FormEvent } from "react"

const salesNumbers = [{ value: "51915188611", label: "Ing. Gustavo" }, { value: "51960240708", label: "Ing. Jesús" }]
const questions = [
  { title: "¿Qué tipo de proyecto quieres?", options: ["Unifamiliar", "Multifamiliar", "Negocio", "Otro"] },
  { title: "¿Cuántos pisos tendrá?", options: ["1", "2", "3", "4 a más"] },
  { title: "¿Cuántos metros cuadrados tiene tu terreno?", options: ["Medianera", "Esquina"], includesArea: true },
  { title: "¿Cuándo quieres empezar tu diseño?", options: ["Lo más antes posible", "Dos meses", "Tres meses"] },
  { title: "¿Cuándo quieres empezar tu obra?", options: ["Dos meses", "Tres meses", "Un año"] },
]
const totalSteps = questions.length + 1
const departments = [...new Set(peruProvinces.map(item => item.region))].sort((a, b) => a.localeCompare(b, "es"))
const countryNames = new Intl.DisplayNames(["es"], { type: "region" })
const countries = getCountries().map(code => ({
  code,
  name: countryNames.of(code) ?? code,
  prefix: getCountryCallingCode(code),
})).sort((a, b) => Number(b.code === "PE") - Number(a.code === "PE") || a.name.localeCompare(b.name, "es"))

export function ProjectSurvey() {
  const router = useRouter()
  const [open, setOpen] = useState(true)
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState(() => questions.map(() => ""))
  const [area, setArea] = useState("")
  const [other, setOther] = useState("")
  const [contact, setContact] = useState({ first: "", last: "", dni: "", phone: "", email: "" })
  const [country, setCountry] = useState<CountryCode>("PE")
  const [department, setDepartment] = useState("")
  const [province, setProvince] = useState("")
  const [district, setDistrict] = useState("")
  const [seller, setSeller] = useState(salesNumbers[0].value)
  const [error, setError] = useState("")
  const [link, setLink] = useState("")
  const heading = useRef<HTMLHeadingElement>(null)
  const provinces = peruProvinces.filter(item => item.region === department)
  const selectedProvince = provinces.find(item => item.code === province)
  const selectedDistrict = selectedProvince?.districts.find(item => item.code === district)
  const question = questions[step]
  const isAreaQuestion = question?.includesArea
  const selectedCountry = countries.find(item => item.code === country)!

  useEffect(() => { heading.current?.focus() }, [step])

  function close() {
    setOpen(false)
    router.replace("/", { scroll: false })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    if (question) {
      if (isAreaQuestion) {
        setError("Selecciona Medianera o Esquina para continuar.")
        return
      }
      if (!answers[step] || (step === 0 && answers[0] === "Otro" && !other.trim())) {
        setError(answers[step] === "Otro" ? "Especifica el tipo de proyecto." : "Selecciona una respuesta para continuar.")
        return
      }
      setStep(step + 1)
      return
    }

    const phone = parsePhoneNumberFromString(contact.phone.trim(), { defaultCountry: country, extract: false })
    if (!phone || !phone.isValid() || phone.countryCallingCode !== selectedCountry.prefix) {
      setError("Revisa el número de celular y el prefijo del país seleccionado.")
      return
    }
    if (!contact.first.trim() || !contact.last.trim() || !/^[0-9]{8}$/.test(contact.dni.trim())) {
      setError("Escribe tu nombre, apellidos y un DNI de 8 dígitos.")
      return
    }

    if (country === "PE" && (!selectedProvince || !selectedDistrict)) {
      setError("Selecciona el departamento, la provincia y el distrito del proyecto.")
      return
    }

    const message = [
      "Hola, CIM. Quiero conversar sobre mi proyecto.",
      "",
      "Tipo de proyecto: " + (answers[0] === "Otro" ? other.trim() : answers[0]),
      "Número de pisos: " + answers[1],
      "Área del terreno: " + area.trim() + " m²",
      "Tipo de frente: " + answers[2],
      "Inicio del diseño: " + answers[3],
      "Inicio de obra: " + answers[4],
      ...(country === "PE" && selectedProvince && selectedDistrict ? [
        "Departamento: " + selectedProvince.region,
        "Provincia: " + selectedProvince.name,
        "Distrito: " + selectedDistrict.name,
      ] : []),
      "",
      "Nombre: " + contact.first.trim(),
      "Apellidos: " + contact.last.trim(),
      "DNI: " + contact.dni.trim(),
      "Celular: " + phone.number,
      "Correo: " + contact.email.trim(),
    ].join("\n")
    const url = "https://wa.me/" + seller + "?text=" + encodeURIComponent(message)
    setLink(url)
    window.open(url, "_blank", "noopener,noreferrer")
  }

  return (
    <Dialog.Root open={open} onOpenChange={value => { if (!value) close() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="survey-overlay" />
        <Dialog.Content className="survey-panel" onOpenAutoFocus={event => {
          event.preventDefault()
          heading.current?.focus()
        }}>
          <header className="survey-brand">
            <img src="/logos/cim-symbol.svg" alt="" width="25" height="30" />
            <span>CIM DESIGN STUDIO</span>
            <Dialog.Close className="survey-close" aria-label="Cerrar encuesta"><X size={21} /></Dialog.Close>
          </header>
          <div className="survey-progress" role="progressbar" aria-label="Avance de la encuesta" aria-valuemin={0} aria-valuemax={totalSteps} aria-valuenow={step + 1}>
            {Array.from({ length: totalSteps }, (_, index) => <span key={index} data-active={index <= step} />)}
          </div>
          <p className="survey-step">PASO {step + 1} DE {totalSteps}</p>
          <Dialog.Title ref={heading} tabIndex={-1}>{question?.title ?? "¿Cómo te contactamos?"}</Dialog.Title>
          <Dialog.Description className="survey-description">{question
            ? (isAreaQuestion ? "Puedes indicar un área aproximada." : step === 0 ? "Cuéntanos qué tienes en mente para empezar a conversar." : "Elige la opción que mejor se ajuste a tu proyecto.")
            : "Reuniremos tus datos y respuestas en un mensaje de WhatsApp para el equipo de CIM."}</Dialog.Description>

          <form onSubmit={submit}>
            {question ? (
              <fieldset key={step} className="survey-options" aria-label={question.title}>
                {isAreaQuestion && (
                  <>
                    <label className="survey-field">Área del terreno (m²)
                      <input id="cim-survey-area" inputMode="decimal" required maxLength={12} value={area} onChange={event => {
                        setArea(event.target.value)
                        setError("")
                      }} />
                    </label>
                    <p className="survey-description" id="cim-survey-front">¿Tu terreno es medianero o está en esquina?</p>
                  </>
                )}
                {question.options.map(option => (
                  <button type="button" key={option} className="survey-option"
                    aria-describedby={isAreaQuestion ? "cim-survey-front" : undefined}
                    data-selected={answers[step] === option}
                    onClick={() => {
                      const areaValue = area.trim()
                      if (isAreaQuestion && (!/^[0-9]+(?:[.,][0-9]+)?$/.test(areaValue) || Number(areaValue.replace(",", ".")) <= 0)) {
                        setError("Ingresa un área mayor a 0 m².")
                        document.getElementById("cim-survey-area")?.focus()
                        return
                      }
                      setAnswers(previous => previous.map((answer, index) => index === step ? option : answer))
                      setError("")
                      if (step !== 0 || option !== "Otro") setStep(step + 1)
                      else requestAnimationFrame(() => document.getElementById("cim-survey-other")?.focus())
                    }}>
                    <span>{option}</span><ArrowRight size={17} aria-hidden="true" />
                  </button>
                ))}
                {step === 0 && answers[0] === "Otro" && (
                  <div className="survey-other">
                    <label className="survey-field">Especifica el tipo de proyecto
                      <input id="cim-survey-other" value={other} onChange={event => setOther(event.target.value)} required maxLength={120} />
                    </label>
                    <button type="submit" aria-label="Confirmar tipo de proyecto" className="survey-other-confirm"><ArrowRight size={19} aria-hidden="true" /></button>
                  </div>
                )}
              </fieldset>
            ) : (
              <>
                <div className="survey-fields">
                  <label className="survey-field">Nombre
                    <input autoComplete="given-name" required maxLength={80} value={contact.first} onChange={e => setContact({ ...contact, first: e.target.value })} />
                  </label>
                  <label className="survey-field">Apellidos
                    <input autoComplete="family-name" required maxLength={100} value={contact.last} onChange={e => setContact({ ...contact, last: e.target.value })} />
                  </label>
                  <label className="survey-field">DNI
                    <input inputMode="numeric" pattern="[0-9]{8}" title="8 dígitos" required maxLength={8} value={contact.dni} onChange={e => setContact({ ...contact, dni: e.target.value })} />
                  </label>
                  <label className="survey-field">Correo electrónico
                    <input type="email" autoComplete="email" required maxLength={150} value={contact.email} onChange={e => setContact({ ...contact, email: e.target.value })} />
                  </label>
                  <div className="survey-phone">
                    <div className="survey-field">
                      <span id="cim-country-label">País y prefijo</span>
                      <Select.Root value={country} onValueChange={value => { setCountry(value as CountryCode); setLink("") }}>
                        <Select.Trigger className="survey-country-trigger" aria-labelledby="cim-country-label">
                          <Select.Value />
                          <Select.Icon asChild><ChevronDown size={16} /></Select.Icon>
                        </Select.Trigger>
                        <Select.Portal>
                          <Select.Content position="popper" sideOffset={6} className="survey-country-menu">
                            <Select.Viewport>
                              {countries.map(item => (
                                <Select.Item key={item.code} value={item.code} className="survey-country-option" textValue={item.name}>
                                  <Select.ItemText>
                                    <span className="survey-country-value"><span aria-hidden="true" className={"fi fi-" + item.code.toLowerCase()} /><span>{item.name} (+{item.prefix})</span></span>
                                  </Select.ItemText>
                                </Select.Item>
                              ))}
                            </Select.Viewport>
                          </Select.Content>
                        </Select.Portal>
                      </Select.Root>
                    </div>
                    <label className="survey-field">Número de celular
                      <input type="tel" autoComplete="tel-national" required maxLength={24} value={contact.phone} onChange={e => setContact({ ...contact, phone: e.target.value })} />
                    </label>
                  </div>
                </div>
                {country === "PE" && (
                  <fieldset className="survey-location">
                    <legend>Ubicación del proyecto</legend>
                    <div className="survey-location-fields">
                      <label className="survey-field survey-department"><span id="cim-department-label">Departamento</span>
                        <select aria-labelledby="cim-department-label" required value={department} onChange={event => {
                          setDepartment(event.target.value)
                          setProvince("")
                          setDistrict("")
                          setError("")
                          setLink("")
                        }}>
                          <option value="">Selecciona un departamento</option>
                          {departments.map(item => <option value={item} key={item}>{item}</option>)}
                        </select>
                      </label>
                      <label className="survey-field"><span id="cim-province-label">Provincia</span>
                        <select aria-labelledby="cim-province-label" required disabled={!department} value={province} onChange={event => {
                          setProvince(event.target.value)
                          setDistrict("")
                          setError("")
                          setLink("")
                        }}>
                          <option value="">{department ? "Selecciona una provincia" : "Elige un departamento"}</option>
                          {provinces.map(item => <option value={item.code} key={item.code}>{item.name}</option>)}
                        </select>
                      </label>
                      <label className="survey-field"><span id="cim-district-label">Distrito</span>
                        <select aria-labelledby="cim-district-label" required disabled={!selectedProvince} value={district} onChange={event => {
                          setDistrict(event.target.value)
                          setError("")
                          setLink("")
                        }}>
                          <option value="">{selectedProvince ? "Selecciona un distrito" : "Elige primero la provincia"}</option>
                          {selectedProvince?.districts.map(item => <option value={item.code} key={item.code}>{item.name}</option>)}
                        </select>
                      </label>
                    </div>
                  </fieldset>
                )}
                <label className="survey-field survey-seller">¿Qué asesor quieres que se ponga en contacto contigo?
                  <select value={seller} onChange={event => { setSeller(event.target.value); setLink("") }}>
                    {salesNumbers.map(number => <option key={number.value} value={number.value}>{number.label}</option>)}
                  </select>
                </label>
              </>
            )}
            {error && <p role="alert" className="survey-error">{error}</p>}
            <footer className="survey-controls">
              {step > 0 ? <button type="button" onClick={() => { setStep(step - 1); setError(""); setLink("") }}><ArrowLeft size={16} /> Atrás</button> : <span />}
              {!question && <button className="survey-next" type="submit">Abrir WhatsApp <ArrowUpRight size={17} /></button>}
            </footer>
            {!question && <p className="survey-hint">Confirma el envío desde WhatsApp. CIM recibe tus respuestas al enviar el mensaje.</p>}
            {link && <p className="survey-hint" role="status">¿No se abrió WhatsApp? <a href={link} target="_blank" rel="noopener noreferrer">Abrir el mensaje preparado</a></p>}
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
