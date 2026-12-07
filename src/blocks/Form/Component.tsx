import { FormBlock } from '@/payload-types'
import { ContactForm } from './ContactForm'
import { DynamicForm } from './DynamicForm'
import Container from '@/components/Container'
import { RegistrationForm } from './RegistrationForm'
import {
  getPublicRegistrationSeason,
  registrationClosedMessage,
} from '@/utilities/publicRegistration'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

export type PostError = {
  message: string
  status?: string
}

export const FormBlockRouter = async (props: FormBlock & { nested?: boolean }) => {
  const { form, nested } = props
  const { formType } = typeof form !== 'string' ? form : {}

  if (formType === 'dynamic') {
    if (nested) return <DynamicForm {...props} />
    return (
      <Container>
        <div className="mx-auto max-w-2xl">
          <DynamicForm {...props} />
        </div>
      </Container>
    )
  }

  if (typeof form === 'object' && formType === 'static') {
    if (form.form === 'contact') {
      if (nested) return <ContactForm {...props} />
      return (
        <Container>
          <div className="mx-auto max-w-2xl">
            <ContactForm {...props} />
          </div>
        </Container>
      )
    }
    if (form.form === 'registration') {
      const payload = await getPayload({ config: configPromise })
      const season = await getPublicRegistrationSeason(payload)
      const registration = season ? (
        <RegistrationForm {...props} season={season} />
      ) : (
        <section>
          <h1 className="mb-4 text-3xl font-semibold">Junior Golf Registration</h1>
          <p>{registrationClosedMessage}</p>
        </section>
      )
      if (nested) return registration
      return (
        <Container>
          <div className="mx-auto max-w-2xl">{registration}</div>
        </Container>
      )
    }
  }
}
