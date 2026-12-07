import { APIError, type CollectionConfig } from 'payload'
import {
  getPublicRegistrationSeason,
  registrationClosedMessage,
} from '@/utilities/publicRegistration'
import { sendEmail } from './sendEmail'

export const FormSubmissions: CollectionConfig = {
  slug: 'form-submissions',
  access: {
    read: () => true,
    create: () => true,
    update: () => false,
    delete: () => false,
  },
  admin: {
    group: 'Forms',
  },
  fields: [
    {
      name: 'form',
      type: 'relationship',
      admin: {
        readOnly: true,
      },
      relationTo: 'forms',
      required: true,
    },
    {
      name: 'data',
      type: 'json',
      required: true,
    },
  ],
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation !== 'create' || typeof data.form !== 'string') {
          return data
        }

        const form = await req.payload.findByID({ collection: 'forms', id: data.form, req })
        if (
          form.formType === 'static' &&
          form.form === 'registration' &&
          !(await getPublicRegistrationSeason(req.payload))
        ) {
          throw new APIError(registrationClosedMessage, 403)
        }
        return data
      },
    ],
    afterChange: [(data) => sendEmail(data)],
  },
}
