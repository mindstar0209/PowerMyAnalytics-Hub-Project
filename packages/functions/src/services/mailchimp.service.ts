import {mailchimpApiConfig} from '../config/mailchimp';
const md5 = require('js-md5');
import {retry} from '../utils/retry/retry';
import {SystemLogsService} from './system-logs/system-logs.service';
import {mysqlDate} from '../../../shared/utils/date/date';
import {Dictionary} from '../../../shared/interfaces/dictionary.interface';

const Mailchimp = require('mailchimp-api-v3');

const client = new Mailchimp(mailchimpApiConfig.apiKey);

export class MailchimpListService {
  private members: string[] = [];
  private newTags: string[] = [];
  private organizationId: string | null = null;

  static hashEmail(email: string) {
    return md5(email.toLowerCase());
  }

  static async batch(data: any[], options: any) {
    try {
      return retry(() => client.batch(data, options));
    } catch (error) {
      MailchimpListService.throwError(error);
    }
  }

  private static throwError(error: any) {
    const status: number = error.status;
    const title: string = error.title;
    const detail: string = error.detail;
    throw new Error(' Status: ' + status + ' ' + title + ': ' + detail);
  }

  async getTagsForMember(email: string) {
    const path =
      '/lists/' + mailchimpApiConfig.listId + '/members/' + MailchimpListService.hashEmail(email) + '/tags?count=500';

    const updatePayload: Dictionary = {};
    const startTime = Date.now();
    const log = await SystemLogsService.log('mailchimp', {
      date: mysqlDate(new Date()),
      organizationId: this.organizationId,
      type: 'get-tags',
      payload: path,
    });

    let tags: string[] = [];
    try {
      const results = await retry(() => client.get(path));
      tags = results.tags.map((tag: any) => tag.name);
    } catch (error) {
      if (error.status === 404) {
        // User not part of mailchimp list.
        updatePayload.error = 'User not found.';
        updatePayload.executionTime = (Date.now() - startTime) / 1000;
        await log.update(updatePayload);
        return [];
      } else {
        updatePayload.executionTime = (Date.now() - startTime) / 1000;
        updatePayload.error = error.message;
        await log.update(updatePayload);
        MailchimpListService.throwError(error);
      }
    }
    updatePayload.executionTime = (Date.now() - startTime) / 1000;
    await log.update(updatePayload);
    return tags;
  }

  getStagedTags() {
    return {
      tags: this.newTags,
      members: this.members,
    };
  }

  clearStagedTags() {
    this.newTags = [];
    this.members = [];
  }

  addMember(email: string) {
    if (email) {
      this.members.push(email);
    }
  }

  addTag(name: string) {
    this.newTags.push(name);
  }

  setOrganizationId(id: string) {
    this.organizationId = id;
  }

  async updateTags() {
    if (this.members.length === 0) {
      console.warn('No members to update');
      return;
    }

    const currentTags: string[] = await this.getTagsForMember(this.members[0]);
    const removeTags = Object.values(currentTags).filter(tag => this.newTags.indexOf(tag) < 0);
    const mailchimpTags = [
      ...this.newTags.map(tag => ({name: tag, status: 'active'})),
      ...removeTags.map(tag => ({name: tag, status: 'inactive'})),
    ];

    const payload: any[] = [];
    // Add members to payload
    this.members.forEach(email => {
      payload.push({
        path: '/lists/' + mailchimpApiConfig.listId + '/members/' + MailchimpListService.hashEmail(email),
        method: 'put',
        body: {
          status_if_new: 'subscribed',
          email_address: email,
        },
      });
      payload.push({
        path: '/lists/' + mailchimpApiConfig.listId + '/members/' + MailchimpListService.hashEmail(email) + '/tags',
        method: 'post',
        body: {
          tags: mailchimpTags,
        },
      });
    });

    const updatePayload: Dictionary = {};
    const startTime = Date.now();
    const log = await SystemLogsService.log('mailchimp', {
      date: mysqlDate(new Date()),
      organizationId: this.organizationId,
      type: 'set-tags',
      payload: JSON.stringify(payload),
    });

    try {
      await MailchimpListService.batch(payload, {
        wait: true,
        interval: 2000,
        unpack: true,
        verbose: false,
      });
    } catch (error) {
      updatePayload.executionTime = (Date.now() - startTime) / 1000;
      updatePayload.error = error.message;
      await log.update(updatePayload);
      console.log('Mailchimp Error: ', error);
      throw error;
    }
    updatePayload.executionTime = (Date.now() - startTime) / 1000;
    await log.update(updatePayload);
  }

  // Used for debugging only.
  setMembers(members: string[]) {
    if (members.length) {
      this.members = members;
    }
  }
}
