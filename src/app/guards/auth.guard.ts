
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map, take } from 'rxjs';
import { ApiAuthService } from '../services/api-auth.service';

/**
 * Runs auth guard data or state.
 * @param route The route value.
 * @param state The state value.
 */
/** Protects routes that require an authenticated session. */
export const authGuard: CanActivateFn = (route, state) => {
  /** Authenticates the current user session. */
  const authService = inject(ApiAuthService);
  /** Provides navigation for unauthenticated users. */
  const router = inject(Router);

  return authService.loading$.pipe(
    take(1),
    map((loading) => {
      if (loading) {
        return false;
      }

      if (authService.isAuthenticated) {
        return true;
      }

            /** Defines url for application use. */
const url = state.url.split('?')[0];
            /** Defines is Protected Page for application use. */
const isProtectedPage = url.endsWith('/favourites') || url.endsWith('/comparison');

      if (isProtectedPage && route.queryParams['authRequired'] === 'true') {
        return true;
      }

      if (isProtectedPage) {
        return router.createUrlTree([url], {
          queryParams: { authRequired: 'true' },
        });
      }

      return router.createUrlTree(['/login'], {
        queryParams: { authRequired: 'true' },
      });
    }),
  );
};
