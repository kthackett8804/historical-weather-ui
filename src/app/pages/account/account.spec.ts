import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiAuthService } from '../../services/api-auth.service';
import { Account } from './account';

describe('Account', () => {
  const auth = {
    isLoading$: of(false),
    isAuthenticated$: of(false),
    user$: of(null),
    logout: vi.fn(() => of({ message: 'Logged out' })),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Account],
      providers: [
        provideRouter([]),
        { provide: ApiAuthService, useValue: auth },
      ],
    }).compileComponents();
  });

  it('offers sign-in when the user is signed out', () => {
    const fixture = TestBed.createComponent(Account);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-login]')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain(
      'Sign in to access your account and saved weather data.',
    );
    expect(fixture.nativeElement.querySelector('[data-logout]')).toBeNull();
  });

  it('shows account actions instead of sign-in when the user is signed in', () => {
    TestBed.overrideProvider(ApiAuthService, {
      useValue: {
        ...auth,
        isAuthenticated$: of(true),
        user$: of({ username: 'WeatherFan', email: 'fan@example.com' }),
      },
    });
    const fixture = TestBed.createComponent(Account);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('WeatherFan');
    expect(fixture.nativeElement.querySelector('[data-login]')).toBeNull();
    const profileLink = fixture.nativeElement.querySelector(
      '[data-profile]',
    ) as HTMLAnchorElement;
    const logoutButton = fixture.nativeElement.querySelector('[data-logout]') as HTMLButtonElement;

    expect(profileLink?.getAttribute('href')).toBe('/profile/me');
    expect(logoutButton).toBeTruthy();

    auth.logout.mockClear();
    logoutButton.click();
    expect(auth.logout).toHaveBeenCalledOnce();
  });
});
