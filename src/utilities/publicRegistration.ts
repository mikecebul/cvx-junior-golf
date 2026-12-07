import type { Payload } from 'payload'

export const registrationPageSlug = 'register'
export const registrationClosedMessage =
  'Registration is currently closed. Please check back for the next season.'

export const isRegistrationYear = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 2000 && value <= 9999

export const getPublicRegistrationSeason = async (payload: Payload): Promise<string | null> => {
  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: registrationPageSlug }, _status: { equals: 'published' } },
    draft: false,
    depth: 0,
    limit: 1,
    pagination: false,
    select: { registration: true },
  })

  const settings = docs[0]?.registration
  return settings?.enabled && isRegistrationYear(settings.season) ? String(settings.season) : null
}
