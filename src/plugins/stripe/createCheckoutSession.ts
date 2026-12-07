'use server'

import Stripe from 'stripe'
import { baseUrl } from '@/utilities/baseUrl'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { checkRole } from '@/access/checkRole'
import {
  getPublicRegistrationSeason,
  registrationClosedMessage,
} from '@/utilities/publicRegistration'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  //@ts-ignore
  apiVersion: '2022-08-01',
})

const createSession = async (
  registrationIds: string[],
  price: number,
  registrationYear: string,
) => {
  try {
    const session = await stripe.checkout.sessions.create({
      success_url: `${baseUrl}/success`,
      cancel_url: `${baseUrl}/cancel`,

      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `CVX Jr Golf Registration - ${registrationYear}`,
            },
            unit_amount: price * 100,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      metadata: {
        registrationIds: registrationIds.join(','),
      },
    })

    if (session.url) return { url: session.url }
  } catch (error: unknown) {
    return { error: 'Failed to create checkout session' }
  }
}

export const createCheckoutSession = async (registrationIds: string[], price: number) => {
  const payload = await getPayload({ config: configPromise })
  const season = await getPublicRegistrationSeason(payload)
  if (!season) return { error: registrationClosedMessage }
  return createSession(registrationIds, price, season)
}

export const createStaffCheckoutSession = async (registrationIds: string[], price: number) => {
  if (!registrationIds.length) return { error: 'No registrations selected.' }

  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: await headers() })
  if (!checkRole(['editor', 'admin', 'superAdmin'], user)) {
    return { error: 'You must be signed in as staff to create a payment link.' }
  }

  const { docs } = await payload.find({
    collection: 'registrations-v2',
    where: { id: { in: registrationIds } },
    select: { year: true },
    limit: registrationIds.length,
    user,
    overrideAccess: false,
  })
  const year = docs[0]?.year
  if (!year || docs.length !== registrationIds.length || docs.some((doc) => doc.year !== year)) {
    return { error: 'Select existing registrations from the same season.' }
  }

  return createSession(registrationIds, price, year)
}
