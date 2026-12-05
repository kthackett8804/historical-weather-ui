import { Directive, TemplateRef, ViewContainerRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiAuthService } from '../../services/api-auth.service';

@Directive({
  selector: '[appAdminOnly]',
  standalone: true,
})
export class AdminOnlyDirective {
  private readonly template = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly auth = inject(ApiAuthService);
  private hasView = false;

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
