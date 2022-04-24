import {Component, ElementRef, OnInit, ViewChild} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {map, startWith} from 'rxjs/operators';
import {SetConnectorAction} from '../../store/report/report.actions';
import {TemplateStateModel} from '../../store/template/template.state';
import {SetTemplateConnectorsAction} from '../../store/template/template.actions';
import {ReportsService} from '../../services/reports.service.interface';
import {FormControl} from '@angular/forms';

@Component({
  selector: 'app-connectors',
  templateUrl: './connectors.component.html',
  styleUrls: ['./connectors.component.scss']
})
export class ConnectorsComponent implements OnInit {
  @Select(state => state.data.connectors) connectors$: Observable<any[]>;
  @Select(state => state.template) template$: Observable<any>;

  connectors: any[]; // Full list of connectors
  connectorsTemplate: any[]; // Reduced list of connectors for a multi-connector template

  // Connector search
  @ViewChild('search') connectorSearchElement: ElementRef;
  connectorsSearch = new FormControl();
  connectorsFiltered: Observable<any[]>;

  template: TemplateStateModel;
  templateConnectorsSelected: string[] = [];

  constructor(private store: Store, private reportsService: ReportsService) {
    this.template$.subscribe(template => {
      this.template = template;
    });

    this.connectors$.subscribe(connectors => {
      this.connectors = connectors;

      // Set template connectors
      if (this.template) {
        let connectorsTemplateTypes = [];
        const templateInfoSelected = this.template.templateInfo.find(t => t.id === this.template.templateId);

        if (templateInfoSelected) {
          if (templateInfoSelected.version === 1) {
            connectorsTemplateTypes = Object.keys(this.template.templateFieldsMap); // TODO: remove when V1 templates are obsolete
          } else if (templateInfoSelected.version === 2) {
            connectorsTemplateTypes = templateInfoSelected.connectors;

            if (this.template.action === 'add' && this.reportsService.reportList.length > 0) {
              // Further limit available connectors to those not already used

              const connectorsUsed = this.reportsService.reportList.map(report => report['Connector ID']);
              console.log('Template connectors used already:', connectorsUsed);
              connectorsTemplateTypes = connectorsTemplateTypes.filter(c => connectorsUsed.indexOf(c) === -1);
            }
          }
        }

        this.connectorsTemplate = this.connectors.filter(c => connectorsTemplateTypes.indexOf(c.type) > -1);
      }
    });

    // Handle connector search
    this.connectorsFiltered = this.connectorsSearch.valueChanges.pipe(
      startWith<string>(''),
      map(search => this.connectors.filter(c => c.title.toLowerCase().indexOf(search.toLowerCase()) > -1))
    );
  }

  ngOnInit() {
    // For single-connector template immediatley select the connector
    if (this.template && this.template.isSingleConnector && (this.template.action === 'create' || this.template.action === 'add')) {
      const templateInfoSelected = this.template.templateInfo.find(t => t.id === this.template.templateId);

      if (templateInfoSelected) {
        if (templateInfoSelected.version === 1) {
          this.templateConnectorsSelected.push(Object.keys(this.template.templateFieldsMap)[0]); // TODO: remove when V1 templates are obsolete
        } else if (templateInfoSelected.version === 2 && templateInfoSelected.connectors.length > 0) {
          this.templateConnectorsSelected.push(templateInfoSelected.connectors[0]);
        }
      }

      this.setConnectors();
    }
  }

  isMultiConnector(): boolean {
    if (this.template && !this.template.isSingleConnector && (this.template.action === 'create' || this.template.action === 'add')) {
      return true;
    }
    return false;
  }

  isSingleConnector(): boolean {
    if (!this.template ||
      (this.template.action === 'none' || this.template.action === 'edit') ||
      (this.template.isSingleConnector && (this.template.action === 'create' || this.template.action === 'add'))) {
      return true;
    }
    return false;
  }

  clearSearch(event) {
    event.stopPropagation();
    this.connectorsSearch.patchValue('');
  }

  selectConnector(connector) {
    this.store.dispatch(new SetConnectorAction(connector));
  }

  setConnectors() {
    // Multi-connector template
    const connectorObjects = this.templateConnectorsSelected.map((connectorType) => {
      return this.connectors.find(c => c.type === connectorType);
    });

    this.store.dispatch(new SetTemplateConnectorsAction(connectorObjects));

    // Set first connector in template
    if (connectorObjects.length > 0) {
      this.store.dispatch(new SetConnectorAction(connectorObjects[0]));
    }
  }

  onNgModelChange(event) {
    // console.log('onNgModelChange', event, this.templateConnectorsSelected);
  }

  isValidConnectorSelection(): boolean {
    return (this.templateConnectorsSelected.length > 0) ? true : false;
  }

  connectorImage(logoName: string) {
    return `https://hub.powermyanalytics.com/assets/images/providers/${logoName}.png`;
    // return `http://localhost:4200/assets/images/providers/${logoName}.png`;
  }
}
