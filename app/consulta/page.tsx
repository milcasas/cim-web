import type { Metadata } from "next"
import HomePage from "../page"
import { ProjectSurvey } from "@/components/project-survey"
import "flag-icons/css/flag-icons.min.css"
import "./survey.css"

export const metadata: Metadata = {
  title: "Cuéntanos tu proyecto | CIM",
  alternates: { canonical: "/consulta" },
}

export default function ConsultationPage() {
  return <><HomePage /><ProjectSurvey /></>
}
