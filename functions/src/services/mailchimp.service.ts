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
    const client = MailchimpListService.getClient()
    const path = '/lists/' + mailchimpApiConfig.listId + '/members/' + this.hashEmail(email) + '/tags';
    try {
      const results = await client.get(path)
      return results.tags.map((tag: any) => tag.name)
    } catch (error) {
      if (error.status === 404) { // User not part of mailchimp list.
        return [];
      } else {
        MailchimpListService.throwError(error)
      }
    }
  }

  async updateList() {
    const currentTags: string[] = await MailchimpListService.getTagsForMember(this.members[0])
    const removeTags = Object.values(currentTags).filter(tag => this.newTags.indexOf(tag) < 0)
    const mailchimpTags = [
      ...this.newTags.map(tag => ({name: tag, status: 'active'})),
      ...removeTags.map(tag => ({name: tag, status: 'inactive'}))
    ]

    const payload: any[] = []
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

  static async batch(data: any[], options: any) {
    const client = MailchimpListService.getClient()
    try {
      return await client.batch(data, options)
    } catch (error) {
      MailchimpListService.throwError(error)
    }
  }

  private static throwError(error: any) {
    const status: number = error.status;
    const title: string = error.title
    const detail: string = error.detail
    throw new Error(' Status: ' + status + ' ' + title + ': ' + detail);
  }
}


