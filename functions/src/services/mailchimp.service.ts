import {mailchimpApiConfig} from "../config/mailchimp"
import * as md5 from 'js-md5';

const Mailchimp = require('mailchimp-api-v3');

export class MailchimpListService {
  private members: string[] = []
  private newTags: string[] = []

  addMember(email: string) {
    this.members.push(email)
  }

  addTag(name: string) {
    this.newTags.push(name);
  }

  static getClient() {
    return new Mailchimp(mailchimpApiConfig.apiKey)
  }

  static hashEmail(email: string) {
    return md5(email.toLowerCase())
  }

  static async getTagsForMember(email: string) {
    const client = this.getClient()
    const path = '/lists/' + mailchimpApiConfig.listId + '/members/' + this.hashEmail(email) + '/tags';
    try {
      const results = await client.get(path)
      return results.tags.map(tag => tag.name)
    } catch (error) {
      // TODO return empty array on status 404 otherwise throw error
      return [];
    }
  }

  async updateList() {
    const currentTags: string[] = await MailchimpListService.getTagsForMember(this.members[0])
    const removeTags = Object.values(currentTags).filter(tag => this.newTags.indexOf(tag) < 0)
    const mailchimpTags = [
      ...this.newTags.map(tag => ({name: tag, status: 'active'})),
      ...removeTags.map(tag => ({name: tag, status: 'inactive'}))
    ]

    const payload = []
    // Add members to payload
    this.members.forEach(email => {
      payload.push({
        path: '/lists/' + mailchimpApiConfig.listId + '/members/' + MailchimpListService.hashEmail(email),
        method: 'put',
        body: {
          status_if_new: 'subscribed',
          email_address: email
        }
      })
      payload.push({
        path: '/lists/' + mailchimpApiConfig.listId + '/members/' + MailchimpListService.hashEmail(email) + '/tags',
        method: 'post',
        body: {
          tags: mailchimpTags
        }
      })
    })

    return await MailchimpListService.batch(payload, {
      wait: true,
      interval: 2000,
      unpack: true
    })

  }

  static async batch(data, options) {
    const client = this.getClient()
    try {
      await client.batch(data, options)
    } catch (error) {
      //TODO: throw error.
    }
  }
}


