import {MailchimpCampaignsReport} from './campaigns.report';
import {MailChimpAccount} from '../../../../../../../../functions/src/connectors/mailchimp/mailchimp.oauth';
import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {MailchimpAPIClient} from '../../../api/mailchimp.api';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {
    MailChimpReportDataConfig
} from '../../../../../../../../functions/src/connectors/mailchimp/mailchimp.connector';

describe('Mailchimp Campaigns report', () => {
    let reporter: MailchimpCampaignsReport;
    let account: MailChimpAccount;
    let dateRange: DateRange;
    let config: MailChimpReportDataConfig;
    let report: any[];

    beforeEach(() => {
        reporter = new MailchimpCampaignsReport();
        account = {id: '33369841', timezone: 'America/New_York'} as MailChimpAccount;
        dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
        config = {type: 'campaigns'};
        report = [{
            id: '49f4f336d0',
            campaign_title: 'Testing Segments Campaign',
            type: 'regular',
            list_id: 'ff429996ff',
            list_is_active: false,
            list_name: 'John & Morgan Test Email',
            subject_line: "Let's Test Segments",
            preview_text: '',
            emails_sent: 2,
            abuse_reports: 0,
            unsubscribed: 0,
            send_time: '2018-01-19T12:36:07+00:00',
            bounces: {hard_bounces: 0, soft_bounces: 0, syntax_errors: 0},
            forwards: {forwards_count: 0, forwards_opens: 0},
            opens: {
                opens_total: 6,
                unique_opens: 1,
                open_rate: 0.5,
                last_open: '2018-01-19T17:53:43+00:00'
            },
            clicks: {
                clicks_total: 0,
                unique_clicks: 0,
                unique_subscriber_clicks: 0,
                click_rate: 0,
                last_click: ''
            },
            facebook_likes: {recipient_likes: 0, unique_likes: 0, facebook_likes: 0},
            industry_stats: {
                type: 'Software and Web App',
                open_rate: 0.18735235050394122,
                click_rate: 0.016451928687660516,
                bounce_rate: 0.011955299099990503,
                unopen_rate: 0.8006923503960682,
                unsub_rate: 0.003062865859496644,
                abuse_rate: 0.00010904782967334079
            },
            list_stats: {
                sub_rate: 0,
                unsub_rate: 0,
                open_rate: 66.66666666666666,
                click_rate: 16.666666666666664
            },
            ecommerce: {
                total_orders: 0,
                total_spent: 0,
                total_revenue: 0,
                currency_code: 'USD'
            },
            delivery_status: {enabled: false}
        },
            {
                id: 'cfd47c46a5',
                campaign_title: '14 Day Free Trial - MJ - JK Send - Test',
                type: 'regular',
                list_id: 'ff429996ff',
                list_is_active: false,
                list_name: 'John & Morgan Test Email',
                subject_line: 'Test-Drive our Software for FREE',
                preview_text: '',
                emails_sent: 2,
                abuse_reports: 0,
                unsubscribed: 0,
                send_time: '2014-09-16T21:15:10+00:00',
                bounces: {hard_bounces: 0, soft_bounces: 0, syntax_errors: 0},
                forwards: {forwards_count: 0, forwards_opens: 0},
                opens: {
                    opens_total: 28,
                    unique_opens: 2,
                    open_rate: 1,
                    last_open: '2014-09-24T13:32:52+00:00'
                },
                clicks: {
                    clicks_total: 2,
                    unique_clicks: 2,
                    unique_subscriber_clicks: 1,
                    click_rate: 0.5,
                    last_click: '2014-09-17T01:38:00+00:00'
                },
                facebook_likes: {recipient_likes: 0, unique_likes: 0, facebook_likes: 0},
                industry_stats: {
                    type: 'Software and Web App',
                    open_rate: 0.18735235050394122,
                    click_rate: 0.016451928687660516,
                    bounce_rate: 0.011955299099990503,
                    unopen_rate: 0.8006923503960682,
                    unsub_rate: 0.003062865859496644,
                    abuse_rate: 0.00010904782967334079
                },
                list_stats: {
                    sub_rate: 0,
                    unsub_rate: 0,
                    open_rate: 66.66666666666666,
                    click_rate: 16.666666666666664
                },
                ecommerce: {
                    total_orders: 0,
                    total_spent: 0,
                    total_revenue: 0,
                    currency_code: 'USD'
                },
                delivery_status: {enabled: false}
            }];
    });

    it('should get the correct queries', async () => {
        const queries = reporter.queries(account as any);

        expect(queries).toEqual([{account_id: '33369841'}]);
    });

    function setupMockReport(func: CallableFunction) {
        class MockMailchimpAPI {
            async campaignsReport(...args: any[]) {
                return func(...args);
            }
        }

        const api = new MockMailchimpAPI() as unknown as MailchimpAPIClient;
        jest.spyOn(MailchimpAuth, 'getClient').mockImplementation(() => api);
        return jest.spyOn(api, 'campaignsReport');
    }

    it('should get an empty report', async () => {
        setupMockReport(() => new DataResponse([]));

        const report = await reporter.report(account as any, dateRange, config);

        expect(report).toEqual(new DataResponse([]));
    });

    it('should pass extras', async () => {
        const extras = [new PaginationComplexResponse(2000)];

        const campaignsReportSpyOn = setupMockReport(() => new DataResponse([], extras));

        const report = await reporter.report(account as any, dateRange, {...config, page: 1000});

        expect(campaignsReportSpyOn).toHaveBeenCalledWith(1000);

        expect(report).toEqual(new DataResponse([], extras));
    });

    it('should build data', async () => {
        setupMockReport(() => new DataResponse(report));

        const CampaignsReport = await reporter.report(account as any, dateRange, {...config, page: 1000});

        expect(CampaignsReport).toEqual(new DataResponse([
            {
                "abuse_reports": 0,
                "bounces": {
                    "hard_bounces": 0,
                    "soft_bounces": 0,
                    "syntax_errors": 0
                },
                "campaign_id": "49f4f336d0",
                "campaign_title": "Testing Segments Campaign",
                "clicks": {
                    "click_rate": 0,
                    "clicks_total": 0,
                    "last_click": "",
                    "unique_clicks": 0,
                    "unique_subscriber_clicks": 0
                },
                "day": "2022-07-24",
                "delivery_status": {
                    "enabled": false
                },
                "ecommerce": {
                    "currency_code": "USD",
                    "total_orders": 0,
                    "total_revenue": 0,
                    "total_spent": 0
                },
                "emails_sent": 2,
                "facebook_likes": {
                    "facebook_likes": 0,
                    "recipient_likes": 0,
                    "unique_likes": 0
                },
                "forwards": {
                    "forwards_count": 0,
                    "forwards_opens": 0
                },
                "industry_stats": {
                    "abuse_rate": 0.00010904782967334079,
                    "bounce_rate": 0.011955299099990503,
                    "click_rate": 0.016451928687660516,
                    "open_rate": 0.18735235050394122,
                    "type": "Software and Web App",
                    "unopen_rate": 0.8006923503960682,
                    "unsub_rate": 0.003062865859496644
                },
                "list_id": "ff429996ff",
                "list_is_active": false,
                "list_name": "John & Morgan Test Email",
                "list_stats": {
                    "click_rate": 0.16666666666666663,
                    "open_rate": 0.6666666666666665,
                    "sub_rate": 0,
                    "unsub_rate": 0
                },
                "opens": {
                    "last_open": "2018-01-19T17:53:43+00:00",
                    "open_rate": 0.5,
                    "opens_total": 6,
                    "unique_opens": 1
                },
                "preview_text": "",
                "recipients": {
                    "recipient_count": 2
                },
                "send_time": "2018-01-19T07:36:07",
                "subject_line": "Let's Test Segments",
                "type": "regular",
                "unsubscribed": 0
            },
            {
                "abuse_reports": 0,
                "bounces": {
                    "hard_bounces": 0,
                    "soft_bounces": 0,
                    "syntax_errors": 0
                },
                "campaign_id": "cfd47c46a5",
                "campaign_title": "14 Day Free Trial - MJ - JK Send - Test",
                "clicks": {
                    "click_rate": 0.5,
                    "clicks_total": 2,
                    "last_click": "2014-09-17T01:38:00+00:00",
                    "unique_clicks": 2,
                    "unique_subscriber_clicks": 1
                },
                "day": "2022-07-24",
                "delivery_status": {
                    "enabled": false
                },
                "ecommerce": {
                    "currency_code": "USD",
                    "total_orders": 0,
                    "total_revenue": 0,
                    "total_spent": 0
                },
                "emails_sent": 2,
                "facebook_likes": {
                    "facebook_likes": 0,
                    "recipient_likes": 0,
                    "unique_likes": 0
                },
                "forwards": {
                    "forwards_count": 0,
                    "forwards_opens": 0
                },
                "industry_stats": {
                    "abuse_rate": 0.00010904782967334079,
                    "bounce_rate": 0.011955299099990503,
                    "click_rate": 0.016451928687660516,
                    "open_rate": 0.18735235050394122,
                    "type": "Software and Web App",
                    "unopen_rate": 0.8006923503960682,
                    "unsub_rate": 0.003062865859496644
                },
                "list_id": "ff429996ff",
                "list_is_active": false,
                "list_name": "John & Morgan Test Email",
                "list_stats": {
                    "click_rate": 0.16666666666666663,
                    "open_rate": 0.6666666666666665,
                    "sub_rate": 0,
                    "unsub_rate": 0
                },
                "opens": {
                    "last_open": "2014-09-24T13:32:52+00:00",
                    "open_rate": 1,
                    "opens_total": 28,
                    "unique_opens": 2
                },
                "preview_text": "",
                "recipients": {
                    "recipient_count": 2
                },
                "send_time": "2014-09-16T17:15:10",
                "subject_line": "Test-Drive our Software for FREE",
                "type": "regular",
                "unsubscribed": 0
            }
        ]));
    });

    it('should build data with unique send time', async () => {
        report[0].send_time = '';
        report[1].send_time = '-';
        setupMockReport(() => new DataResponse(report));

        const CampaignsReport = await reporter.report(account as any, dateRange, {...config, page: 1000});
        const campaignReportData = CampaignsReport.data;

        expect(campaignReportData[0].send_time).toEqual(null);
        expect(campaignReportData[1].send_time).toEqual(null);
    });

    it('should build data with no open rate', async () => {
        delete report[0].opens.open_rate;
        setupMockReport(() => new DataResponse(report));

        const CampaignsReport = await reporter.report(account as any, dateRange, {...config, page: 1000});
        const campaignReportData = CampaignsReport.data;

        expect(campaignReportData[0].recipients.recipient_count).toEqual(0);
    });
});
