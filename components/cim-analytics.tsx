"use client"

import Script from "next/script"
import { usePathname } from "next/navigation"
import { useEffect } from "react"

type GoogleTagWindow = Window & {
  dataLayer?: unknown[]
  gtag?: (...args: unknown[]) => void
}

const siteOrigin = "https://cim-web.vercel.app"

export function CimAnalytics({ measurementId }: { measurementId: string }) {
  const pathname = usePathname()

  useEffect(() => {
    const analyticsWindow = window as GoogleTagWindow
    const pageLocation = siteOrigin + pathname
    const pageReferrer = document.referrer ? new URL(document.referrer).origin : ""
    if (!analyticsWindow.gtag) {
      const dataLayer = analyticsWindow.dataLayer ??= []
      analyticsWindow.gtag = function () {
        dataLayer.push(arguments)
      }
      analyticsWindow.gtag("js", new Date())
      analyticsWindow.gtag("config", measurementId, {
        send_page_view: false,
        page_location: pageLocation,
        page_referrer: pageReferrer,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      })
    }

    analyticsWindow.gtag("set", { page_location: pageLocation, page_referrer: pageReferrer })
    analyticsWindow.gtag("event", "page_view", { page_location: pageLocation, page_referrer: pageReferrer })
  }, [measurementId, pathname])

  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="afterInteractive" />
}
