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
    if (!analyticsWindow.gtag) {
      const dataLayer = analyticsWindow.dataLayer ??= []
      analyticsWindow.gtag = function () {
        dataLayer.push(arguments)
      }
      analyticsWindow.gtag("js", new Date())
      analyticsWindow.gtag("config", measurementId, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      })
    }

    analyticsWindow.gtag("event", "page_view", {
      page_location: siteOrigin + pathname,
      page_referrer: document.referrer ? new URL(document.referrer).origin : "",
    })
  }, [measurementId, pathname])

  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="afterInteractive" />
}
