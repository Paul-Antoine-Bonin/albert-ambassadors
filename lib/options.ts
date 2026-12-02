export const PROGRAMS = ["Bachelor", "Master"] as const
export const LEVELS = ["B1", "B2", "B3", "M1", "M2"] as const
export const DOMAINS = ["Maths", "Finance", "Data & AI", "Computer science", "Entrepreneurship", "Business & Strategy", "Marketing", "Not sure yet"] as const
export const LANGUAGES = ["French", "English", "Spanish", "Italian"] as const
export const CONCERNS = ["Courses & workload", "Maths level", "Internships & careers", "Studying abroad", "Campus life", "Housing", "Tuition & funding", "Admissions process"] as const
export const OUTCOMES = ["unknown", "not_applied", "applied", "admitted", "enrolled"] as const

export const PHONE_RETENTION_DAYS = 30
export const MAX_PICKS = 3

export const split = (s: string | null | undefined) =>
  (s || "").split(",").map((x) => x.trim()).filter(Boolean)
