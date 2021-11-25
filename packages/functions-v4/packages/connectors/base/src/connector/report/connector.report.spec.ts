import {ConnectorReport, DateInvariantConnectorReport, LifetimeConnectorReport} from './connector.report';

describe('Connector Report', () => {
  describe('datesConfig', () => {
    it('should not have config if only one date supplied', () => {
      class MockConnectorReport extends ConnectorReport {
        type = 'test';
        title = 'Test';
      }

      const config = new MockConnectorReport().datesConfig();
      expect(config).toBeNull();
    });

    it('should not have config if only one date supplied', () => {
      class MockConnectorReport extends ConnectorReport {
        type = 'test';
        dateColumns = ['a'];
      }

      const config = new MockConnectorReport().datesConfig();
      expect(config).toBeNull();
    });

    it('should have config if more than one date supplied', () => {
      class MockConnectorReport extends ConnectorReport {
        type = 'test';
        title = 'Test';

        dateColumns = ['a', 'b'];
      }

      const config = new MockConnectorReport().datesConfig();
      expect(config).toEqual({
        'type': 'SELECT_SINGLE',
        'displayName': 'Test Date',
        'helpText': 'What date to go by when reporting Test',
        'integrations': {'ga': false,},
        'name': 'date_test',
        'options': [
          {'label': 'a', 'value': '',},
          {'label': 'b', 'value': 'b',},
        ],
        'parameterControl': {'allowOverride': true},
      });
    });
  });

  describe('LifetimeConnectorReport', () => {
    it('should create', () => {
      class MockConnectorReport extends LifetimeConnectorReport {
        type = 'test';
        title = 'Test';

        groupKeys = ['b'];
      }

      const report = new MockConnectorReport();
      expect(report).toBeTruthy();
    });
  });

  describe('DateInvariantConnectorReport', () => {
    it('should create', () => {
      class MockConnectorReport extends DateInvariantConnectorReport {
        type = 'test';
        title = 'Test';
      }

      const report = new MockConnectorReport();
      expect(report).toBeTruthy();
    });
  });
});


