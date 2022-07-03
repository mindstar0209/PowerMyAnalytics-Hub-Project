import {setupFirebaseTestEnvironment} from '../../firebase.extend-spec';
import {organizationsService} from '../index';
import {toShortISO} from '@pma/shared/lib/utils/date/date';

describe('Organizations Service', () => {
  setupFirebaseTestEnvironment();

  describe('updateIntegrationUsage', () => {
    it('should create integration usage for new integration', async () => {
      await organizationsService.create('testOrg', {integrations: {}});
      const organization = await organizationsService.get('testOrg');
      await organizationsService.updateIntegrationUsage(organization, 'test');

      const organizationSnapshot = await organizationsService.get('testOrg');
      const integration = organizationSnapshot.get('integrations.test');
      expect(integration).toBeTruthy();
      expect(integration.status).toEqual('trial');
      const today = toShortISO(new Date());
      expect(toShortISO(integration.usedFirst.toDate())).toEqual(today);
      expect(toShortISO(integration.usedLast.toDate())).toEqual(today);
    });

    it('should update integration usage for old integration', async () => {
      await organizationsService.create('testOrg', {
        integrations: {
          test: {
            usedFirst: new Date('1970-01-01'),
            usedLast: new Date('1970-01-01'),
          },
        },
      });
      const organization = await organizationsService.get('testOrg');
      await organizationsService.updateIntegrationUsage(organization, 'test');

      const organizationSnapshot = await organizationsService.get('testOrg');
      const integration = organizationSnapshot.get('integrations.test');
      const today = toShortISO(new Date());
      expect(toShortISO(integration.usedFirst.toDate())).not.toEqual(today);
      expect(toShortISO(integration.usedLast.toDate())).toEqual(today);
    });

    it('should not update integration usage for new integration', async () => {
      await organizationsService.create('testOrg', {
        integrations: {
          test: {
            usedFirst: new Date(),
            usedLast: new Date(),
          },
        },
      });
      const organization = await organizationsService.get('testOrg');
      const spy = jest.spyOn(organizationsService, 'update');
      await organizationsService.updateIntegrationUsage(organization, 'test');
      expect(spy).not.toHaveBeenCalled();
    });
  });
});
