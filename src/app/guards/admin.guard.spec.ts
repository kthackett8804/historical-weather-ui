import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { vi } from 'vitest';
import { ApiAuthService } from '../services/api-auth.service';
import { adminGuard } from './admin.guard';

describe('adminGuard', () => {
  it('allows an authenticated admin', async () => {
    const auth = {
      loading$: of(false),
      isAuthenticated: true,
      isAdmin: true,
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: ApiAuthService, useValue: auth },
        { provide: Router, useValue: { navigate: () => Promise.resolve(true) } },
      ],
    });

    const result = TestBed.runInInjectionContext(() =>
      adminGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

    await expect(firstValueFrom(result as Observable<boolean>)).resolves.toBe(true);
  });

  it('denies a non-admin user and redirects them home', async () => {
    const navigate = vi.fn(() => Promise.resolve(true));
    const auth = {
      loading$: of(false),
      isAuthenticated: true,
      isAdmin: false,
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: ApiAuthService, useValue: auth },
        { provide: Router, useValue: { navigate } },
      ],
    });

    const result = TestBed.runInInjectionContext(() =>
      adminGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

    await expect(firstValueFrom(result as Observable<boolean>)).resolves.toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/']);
  });
});
