import {Injectable} from '@angular/core';
import {Action, State, StateContext, Store} from '@ngxs/store';
import {DisplayError, FetchPricingInfo, ResetError, StartLoading, StopLoading} from '@store/app/app.actions';
import {SubscriptionPlan} from '../../../../../shared/types/organization';
import {PricingService} from '@core/services/pricing/pricing.service';

export interface AppStatePricingModel {
  plans: SubscriptionPlan[],
  addons: SubscriptionPlan[]
}

export interface AppStateModel {
  isLoading: boolean;
  error: string;
  pricing?: AppStatePricingModel
}

const initialState: AppStateModel = {
  isLoading: false,
  error: null
};

@Injectable()
@State<AppStateModel>({
  name: 'app',
  defaults: initialState
})
export class AppState {

  constructor(private pricingService: PricingService,) {
  }

  @Action(StartLoading)
  async startLoading({patchState}: StateContext<AppStateModel>) {
    return patchState({isLoading: true});
  }

  @Action(StopLoading)
  async stopLoading({patchState}: StateContext<AppStateModel>) {
    return patchState({isLoading: false});
  }

  @Action(DisplayError)
  async displayError({patchState}: StateContext<AppStateModel>, {message}: DisplayError) {
    return patchState({error: message});
  }

  @Action(ResetError)
  async resetError({patchState}: StateContext<AppStateModel>) {
    return patchState({error: null});
  }

  @Action(FetchPricingInfo)
  async fetchPricingInfo({getState, patchState, dispatch}: StateContext<AppStateModel>) {
    const {pricing} = getState();
    if(!pricing) {
      let pricing;
      try {
        pricing = await this.pricingService.getPricingInfo();
      } catch (e) {
        dispatch(new DisplayError(e));
      }

      return patchState({pricing});
    }
    return patchState({error: null});
  }
}
