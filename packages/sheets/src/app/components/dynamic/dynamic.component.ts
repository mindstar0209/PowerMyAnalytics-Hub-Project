import {
  Component,
  ComponentFactoryResolver, ComponentRef,
  Input,
  OnInit,
  Type,
  ViewChild,
  ViewContainerRef
} from '@angular/core';

@Component({
  selector: 'app-dynamic',
  templateUrl: './dynamic.component.html',
  styleUrls: ['./dynamic.component.scss']
})
export class DynamicComponent implements OnInit {

  @ViewChild('host', {static: true, read: ViewContainerRef}) host: ViewContainerRef;
  @Input() component: Type<Component>;

  ref: ComponentRef<any>;

  constructor(private componentFactoryResolver: ComponentFactoryResolver) {
  }

  ngOnInit() {
    const componentFactory = this.componentFactoryResolver.resolveComponentFactory(this.component);

    this.host.clear();
    this.ref = this.host.createComponent(componentFactory);
  }
}
