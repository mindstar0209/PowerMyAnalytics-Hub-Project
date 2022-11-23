import {Injectable} from '@angular/core';
import {Observable, of, from} from 'rxjs';
import {catchError, distinctUntilChanged, filter, map, switchMap, tap} from 'rxjs/operators';
import {Action, NgxsOnInit, Select, State, StateContext} from '@ngxs/store';
import {DisplayError, StartLoading, StopLoading} from '@store/app/app.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '@pma/shared/types/organization';
import {PublicUserData} from '@pma/shared/types/user';
import {ReportGroupModel, ReportDefinitionModel} from '@pma/shared/types/reports';
import {ReportsService} from '@core/services/reports/reports.service';
import {
  StreamReportsData,
  AddReport,
  UpdateReport,
  RemoveReport,
  UpdateReportDateRange,
  LogReportExecution,
  AssignReportGroupMultiple,
  StreamReportTemplates,
} from '@store/reports/reports.actions';
import {
  StreamReportGroups,
  CreateReportGroup,
  DeleteReportGroup,
  RenameReportGroup,
  AssignReportGroup,
} from '@store/reports/reports.actions';
import {TemplateDataExplorer} from '@pma/shared/types/template/template.interface';

export interface ReportsStateModel {
  isInitialized: boolean;
  isInitializedGroups: boolean;
  isInitializedTemplates: boolean;
  reports: ReportDefinitionModel[];
  reportGroups: ReportGroupModel[];
  reportTemplates: TemplateDataExplorer[];
}

const initialState: ReportsStateModel = {
  isInitialized: false,
  isInitializedGroups: false,
  isInitializedTemplates: false,
  reports: [],
  reportGroups: [],
  reportTemplates: [],
};

@Injectable()
@State<ReportsStateModel>({
  name: 'reports',
  defaults: initialState,
})
export class ReportsState implements NgxsOnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  usersData: PublicUserData[];

  constructor(private service: ReportsService) {}

  ngxsOnInit({dispatch}: StateContext<ReportsStateModel>) {
    // Get organization users
    this.organization$
      .pipe(
        filter(Boolean),
        map((organization: OrganizationModel) => organization.usersData),
        filter(Boolean),
        distinctUntilChanged(),
        tap((usersData: PublicUserData[]) => {
          this.usersData = usersData;
        })
      )
      .subscribe();

    // Get reports and report groups
    dispatch([StreamReportsData, StreamReportGroups, StreamReportTemplates]);
  }

  @Action(StreamReportsData)
  streamReportsData({dispatch, patchState}: StateContext<ReportsStateModel>) {
    return this.organization$.pipe(
      map((organization: OrganizationModel) => (organization ? organization.id : null)),
      filter(Boolean),
      distinctUntilChanged(),
      tap((organizationId: string) => {
        // console.log('StreamReportsData initialize for organization:', organizationId);
        patchState({isInitialized: false, reports: []});
      }),
      switchMap((organizationId: string) => this.service.getReportsList(organizationId, this.usersData)),
      tap(reports => {
        // console.log('StreamReportsData reports:', reports);
        patchState({
          isInitialized: true,
          reports,
        });
      }),
      catchError(e => dispatch(new DisplayError(e)))
    );
  }

  @Action(StreamReportGroups)
  streamReportGroups({dispatch, patchState}: StateContext<ReportsStateModel>) {
    return this.organization$.pipe(
      map((organization: OrganizationModel) => (organization ? organization.id : null)),
      filter(Boolean),
      distinctUntilChanged(),
      tap(() => patchState({isInitializedGroups: false, reportGroups: []})),
      switchMap((organizationId: string) => this.service.getReportGroupsList(organizationId)),
      tap(reportGroups => {
        // console.log('StreamReportGroups:', reportGroups);
        patchState({
          isInitializedGroups: true,
          reportGroups,
        });
      }),
      catchError(e => dispatch(new DisplayError(e)))
    );
  }

  @Action(StreamReportTemplates)
  streamReportTemplates({patchState, dispatch}: StateContext<ReportsStateModel>) {
    return this.service.templatesDataExplorer$.pipe(
      tap((reportTemplates: TemplateDataExplorer[]) => {
        patchState({
          isInitializedTemplates: true,
          reportTemplates,
        });
      }),
      catchError(e => dispatch(new DisplayError(e)))
    );
  }

  @Action(AddReport)
  async addReport({dispatch}: StateContext<ReportsStateModel>, {organizationId, report}: AddReport) {
    let reportCreated;

    try {
      reportCreated = await this.service.createReportDefinition(organizationId, report);
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    return of(reportCreated);
  }

  @Action(UpdateReport)
  async updateReport({dispatch}: StateContext<ReportsStateModel>, {id, report}: UpdateReport) {
    let reportUpdated;

    try {
      reportUpdated = await this.service.updateReportDefinition(id, report);
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    return of(reportUpdated);
  }

  @Action(UpdateReportDateRange)
  async updateReportDateRange(
    {dispatch}: StateContext<ReportsStateModel>,
    {id, reportDateRange}: UpdateReportDateRange
  ) {
    let reportUpdated;

    try {
      reportUpdated = await this.service.updateReportDateRange(id, reportDateRange);
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    return of(reportUpdated);
  }

  @Action(LogReportExecution)
  async logReportExecution(
    {dispatch}: StateContext<ReportsStateModel>,
    {id, source, executionId, exportId, message, isError}: LogReportExecution
  ) {
    let log;

    try {
      log = await this.service.logReportExecution(id, source, executionId, exportId, message, isError);
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    return of(log);
  }

  @Action(RemoveReport)
  async removeReport({dispatch}: StateContext<ReportsStateModel>, {id}: RemoveReport) {
    try {
      return await this.service.deleteReportDefinition(id);
    } catch (e) {
      dispatch(new DisplayError(e));
    }
  }

  // Report groups

  @Action(CreateReportGroup)
  async createReportGroup({dispatch}: StateContext<ReportsStateModel>, {organizationId, groupName}: CreateReportGroup) {
    let groupCreated;

    try {
      groupCreated = await this.service.createReportGroup(organizationId, groupName);
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    return of(groupCreated);
  }

  @Action(DeleteReportGroup)
  async deleteReportGroup({dispatch}: StateContext<ReportsStateModel>, {groupId}: DeleteReportGroup) {
    try {
      return await this.service.deleteReportGroup(groupId);
    } catch (e) {
      dispatch(new DisplayError(e));
    }
  }

  @Action(RenameReportGroup)
  async renameReportGroup({dispatch}: StateContext<ReportsStateModel>, {groupId, groupName}: RenameReportGroup) {
    try {
      return await this.service.renameReportGroup(groupId, groupName);
    } catch (e) {
      dispatch(new DisplayError(e));
    }
  }

  @Action(AssignReportGroup)
  async assignReportGroup({dispatch}: StateContext<ReportsStateModel>, {reportId, groupId}: AssignReportGroup) {
    try {
      return await this.service.assignReportGroup(reportId, groupId);
    } catch (e) {
      dispatch(new DisplayError(e));
    }
  }

  @Action(AssignReportGroupMultiple)
  async assignReportGroupMultiple(
    {dispatch}: StateContext<ReportsStateModel>,
    {reportIds, groupId}: AssignReportGroupMultiple
  ) {
    let updated;

    try {
      updated = await Promise.all(reportIds.map(reportId => this.service.assignReportGroup(reportId, groupId)));
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    return of(updated);
  }
}
