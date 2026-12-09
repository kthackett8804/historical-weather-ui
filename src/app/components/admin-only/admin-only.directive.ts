import { Directive, TemplateRef, ViewContainerRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiAuthService } from '../../services/api-auth.service';

/** Angular class that implements admin Only Directive behavior. */
@Directive({
  selector: '[appAdminOnly]',
  standalone: true,
})
export class AdminOnlyDirective {
  /** template used by this component or service; */
  private readonly template = inject(TemplateRef<unknown>);
  /** view Container used by this component or service; */
  private readonly viewContainer = inject(ViewContainerRef);
  /** auth used by this component or service; */
  private readonly auth = inject(ApiAuthService);
  /** has View used by this component or service; */
  private hasView = false;

  /**
   * Initializes the component or service.
   */
  constructor() {
    this.auth.isAdmin$.pipe(takeUntilDestroyed()).subscribe((isAdmin) => {
      if (isAdmin && !this.hasView) {
        this.viewContainer.createEmbeddedView(this.template);
        this.hasView = true;
      } else if (!isAdmin && this.hasView) {
        this.viewContainer.clear();
        this.hasView = false;
      }
    });
  }
}
