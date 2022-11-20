import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

// Oauth scopes: https://developers.hubspot.com/docs/api/working-with-oauth

export const hubspotOauthScopes: Dictionary<string> = {
  automation: 'This includes workflows.',
  'business-intelligence': 'This includes endpoints that sit on top of sources and email.',
  'crm.lists.read': 'View details about contact lists.',
  'crm.lists.write': 'Create, delete, or make changes to contact lists',
  'crm.objects.companies.read': 'View properties and other details about companies.',
  'crm.objects.companies.write': 'View properties and create, delete, or make changes to companies.',
  'crm.objects.contacts.read': 'View properties and other details about contacts.',
  'crm.objects.contacts.write': 'View properties and create, delete, and make changes to contacts.',
  'crm.objects.deals.read': 'View properties and other details about deals.',
  'crm.objects.deals.write': 'View properties and create, delete, or make changes to deals.',
  'crm.objects.owners.read': 'View details about users assigned to a CRM record.',
  'crm.schemas.companies.read': 'View details about property settings for companies',
  'crm.schemas.companies.write': 'Create, delete, or make changes to property settings for companies.',
  'crm.schemas.contacts.read': 'View details about property settings for contacts.',
  'crm.schemas.contacts.write': 'Create, delete, or make changes to property settings for contacts.',
  'crm.schemas.deals.read': 'View details about property settings for deals.',
  'crm.schemas.deals.write': 'Create, delete, or make changes to property settings for deals.',
  content: 'This includes sites, landing pages, CTA, email, blog, and campaigns.',
  'conversations.read': 'View details about threads in the conversations inbox.',
  'crm.import':
    'Allows you to import records into your CRM. This includes creating new records or modifying any of your existing records for all CRM data types (contacts, companies, deals, tickets, etc). It does not include archiving or deleting any data.',
  'cms.source_code.read_write':
    'Provides the ability to upload and download templates, modules, and other files that developers need to write the code for websites and emails.',
  'crm.objects.custom.read': 'View details about property settings for custom objects.',
  'e-commerce': 'This includes access to e-commerce features.',
  files: 'This includes access to File Manager.',
  forms: 'This includes access to the Forms endpoints.',
  'forms-uploaded-files': 'Download files submitted through a form.',
  hubdb: 'This includes access to HubDB.',
  'integration-sync': 'This exposes the sync API, which allows syncing of most CRM objects.',
  oauth: 'Basic scope required for OAuth.',
  'sales-email-read': 'Grants access to read all details of one-to-one emails sent to contacts.',
  social: 'This includes Social Inbox.',
  tickets: 'This includes access to tickets.',
  timeline: 'Grants access to manage custom events on HubSpot CRM records. This includes creating or updating records.',
  'transactional-email': 'This includes transactional emails and the transactional emails endpoints.',
};
