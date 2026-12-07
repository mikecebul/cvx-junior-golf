import type { CollectionConfig } from 'payload'

import { authenticatedOrPublished } from '../../access/authenticatedOrPublished'
import { slugField } from '@/fields/slug'
import { populatePublishedAt } from '../../hooks/populatePublishedAt'
import { generatePreviewPath } from '../../utilities/generatePreviewPath'
import { revalidatePage } from './hooks/revalidatePage'

import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'
import { Links } from '@/blocks/Links/config'
import { superAdmin } from '@/access/superAdmin'
import { Events } from '@/blocks/EventsBlock/config'
import { RichText } from '@/blocks/RichText/config'
import { EventsPage } from '@/blocks/EventsPage/config'
import { EventCards } from '@/blocks/EventCards/config'
import { FeatureCards } from '@/blocks/FeatureCards/config'
import { Form } from '@/blocks/Form/config'
import { Layout } from '@/blocks/Layout/config'
import { NewTwoColumnLayout } from '@/blocks/NewTwoColumnLayout/config'
import { revalidateDelete } from './hooks/revalidateDelete'
import { editorOrHigher } from '@/access/editorOrHigher'
import { isRegistrationYear, registrationPageSlug } from '@/utilities/publicRegistration'

export const Pages: CollectionConfig = {
  slug: 'pages',
  access: {
    create: editorOrHigher,
    delete: editorOrHigher,
    read: authenticatedOrPublished,
    update: editorOrHigher,
  },
  admin: {
    defaultColumns: ['title', 'slug', 'updatedAt'],
    hideAPIURL: !superAdmin,
    livePreview: {
      url: ({ data, req }) => {
        const path = generatePreviewPath({
          slug: typeof data?.slug === 'string' ? data.slug : '',
          collection: 'pages',
          req,
        })

        return path
      },
    },
    preview: (data, { req }) =>
      generatePreviewPath({
        slug: typeof data?.slug === 'string' ? data.slug : '',
        collection: 'pages',
        req,
      }),
    useAsTitle: 'title',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      type: 'tabs',
      tabs: [
        {
          fields: [
            {
              name: 'layout',
              type: 'blocks',
              blocks: [
                Events,
                RichText,
                Links,
                EventsPage,
                Form,
                NewTwoColumnLayout,
                EventCards,
                FeatureCards,
                Layout,
              ],
              required: true,
            },
          ],
          label: 'Content',
        },
        {
          name: 'meta',
          label: 'SEO',
          fields: [
            {
              name: 'hideFromSearchEngines',
              type: 'checkbox',
              defaultValue: false,
              label: 'Hide from search engines',
            },
            {
              name: 'metadata',
              type: 'group',
              admin: {
                condition: (data) => data.meta.hideFromSearchEngines === false,
              },
              fields: [
                OverviewField({
                  titlePath: 'meta.metadata.title',
                  descriptionPath: 'meta.metadata.description',
                  imagePath: 'meta.metadata.image',
                }),
                MetaTitleField({
                  hasGenerateFn: true,
                }),
                MetaImageField({
                  relationTo: 'media',
                }),

                MetaDescriptionField({}),
                PreviewField({
                  // if the `generateUrl` function is configured
                  hasGenerateFn: true,

                  // field paths to match the target field for data
                  titlePath: 'meta.metadata.title',
                  descriptionPath: 'meta.metadata.description',
                }),
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: {
        position: 'sidebar',
      },
    },
    ...slugField(),
    {
      name: 'registration',
      type: 'group',
      label: 'Registration',
      admin: {
        position: 'sidebar',
        condition: (data) => data.slug === registrationPageSlug,
      },
      fields: [
        {
          name: 'enabled',
          type: 'checkbox',
          label: 'Enable public registration',
          defaultValue: false,
          admin: {
            description: 'Publish this page to open or close registration and payment.',
          },
        },
        {
          name: 'season',
          type: 'number',
          label: 'Registration season',
          admin: {
            condition: (_, siblingData) => Boolean(siblingData.enabled),
            description: 'Enter the four-digit season year (for example, 2027).',
          },
          validate: (value, { siblingData }) =>
            !siblingData.enabled ||
            isRegistrationYear(value) ||
            'Enter a four-digit season year to open registration.',
        },
      ],
    },
  ],
  hooks: {
    afterChange: [revalidatePage],
    beforeChange: [populatePublishedAt],
    afterDelete: [revalidateDelete],
  },
  versions: {
    drafts: {
      autosave: {
        interval: 100, // We set this interval for optimal live preview
      },
    },
    maxPerDoc: 50,
  },
}
