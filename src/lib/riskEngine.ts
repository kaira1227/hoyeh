export type RiskLevel = 'low' | 'medium' | 'high'

export function calculateRisk({
  totalFlags,
  text,
}: {
  totalFlags: number
  text: string
}): RiskLevel {
  const lower = text.toLowerCase()

  if (
    totalFlags >= 5 ||
    lower.includes('suicide') ||
    lower.includes('self harm') ||
    lower.includes('chest pain') ||
    lower.includes('fall') ||
    lower.includes('emergency') ||
    lower.includes('cannot breathe')
  ) {
    return 'high'
  }

  if (
    totalFlags >= 3 ||
    lower.includes('lonely') ||
    lower.includes('depressed') ||
    lower.includes('tired') ||
    lower.includes('pain') ||
    lower.includes('forgot medicine') ||
    lower.includes('missed medication') ||
    lower.includes('no appetite') ||
    lower.includes('dizzy')
  ) {
    return 'medium'
  }

  return 'low'
}

export function getRiskLabel(risk: RiskLevel) {
  if (risk === 'high') return 'Urgent'
  if (risk === 'medium') return 'Needs Review'
  return 'Stable'
}