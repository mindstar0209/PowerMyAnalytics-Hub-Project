import {Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {FetchPricingInfo} from '@store/app/app.actions';
import {Observable} from 'rxjs';
import {AppStatePricingModel} from '@store/app/app.state';
import {SubscriptionPlan} from '../../../../shared/types/organization';

@Component({
  selector: 'app-plans-selector',
  templateUrl: './plans-selector.component.html',
  styleUrls: ['./plans-selector.component.scss']
})
export class PlansSelectorComponent extends BaseComponent implements OnInit {
  @Select(state => state.app.pricing) pricing$: Observable<AppStatePricingModel>;

  @Input() currentPlanCode?: string;
  @Input() showButtons: boolean = false;
  @Input() canCancel: boolean = false;

  @Output() changePlan: EventEmitter<string> = new EventEmitter();
  @Output() cancelPlan: EventEmitter<string> = new EventEmitter();

  isYearly = false;

  constructor(private store: Store) {
    super();
  }

  ngOnInit() {
    this.store.dispatch(FetchPricingInfo);
  }

  getMonthlyPrice(plan: SubscriptionPlan): string {
    if (this.isYearly) {
      return (plan.yearlyPrice / 12).toFixed(2);
    }
    return plan.monthlyPrice.toFixed(2);
  }

  planCode(plan: SubscriptionPlan) {
    if (this.isYearly) {
      return plan.yearlyCode;
    }
    return plan.monthlyCode;
  }
}
