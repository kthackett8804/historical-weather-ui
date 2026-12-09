import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map, take } from 'rxjs/operators';
import { ApiAuthService } from '../services/api-auth.service';

/**
 * Runs admin guard data or state.
 */
/** Protects routes that require administrator privileges. */
export const adminGuard: CanActivateFn = () => {
  /** Authenticates the current administrator session. */
  const authService = inject(ApiAuthService);
  /** Provides navigation for unauthorized users. */
  const router = inject(Router);

  return authService.loading$.pipe(
    take(1),
    map((loading) => {
      if (loading) {
        return false;
      }
      if (authService.isAuthenticated && authService.isAdmin) {
        return true;
      }
      void router.navigate(['/']);
      return false;
    }),
  );
};
