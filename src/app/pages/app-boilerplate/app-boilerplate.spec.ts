import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { ApiAuthService } from '../../services/api-auth.service';
import { AppShell } from './app-boilerplate';

@Component({
  standalone: true,
  template: '',
})
class TestRoute {}

describe('AppShell', () => {
  beforeEach(async () => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-readable-font');
    await TestBed.configureTestingModule({
      imports: [AppShell],
      providers: [
        provideRouter([{ path: '**', component: TestRoute }]),
        {
          provide: ApiAuthService,
          useValue: {
            isLoading$: of(false),
            isAuthenticated$: of(false),
            session$: of(null),
            user$: of(null),
            error$: of(null),
            logout: () => of({ message: 'Logged out' }),
          },
        },
      ],
    }).compileComponents();
  });

  it('links all primary navigation items to their approved routes', () => {
    const fixture = TestBed.createComponent(AppShell);
    fixture.detectChanges();

    const links = Array.from(
      fixture.nativeElement.querySelectorAll('nav[aria-label="Main navigation"] a'),
    ) as HTMLAnchorElement[];

    expect(links.map((link) => [link.textContent?.trim(), link.getAttribute('href')])).toEqual([
      ['Dashboard', '/'],
      ['Weather', '/weather'],
      ['Analytics', '/analytics'],
      ['My Weather', '/favourites'],
      ['Compare', '/comparison'],
      ['My Account', '/account'],
      ['Admin', '/admin/users'],
    ]);
  });

  it('renders the token-expiration notice in the application shell', () => {
    const fixture = TestBed.createComponent(AppShell);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-token-expiration')).toBeTruthy();
  });

  it('toggles the mobile navigation expanded state', () => {
    const fixture = TestBed.createComponent(AppShell);
    fixture.detectChanges();

    const menuButton = fixture.nativeElement.querySelector(
      'button[aria-controls="primary-navigation"]',
    ) as HTMLButtonElement;
    const navigation = fixture.nativeElement.querySelector('#primary-navigation') as HTMLElement;

    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    expect(navigation.classList.contains('open')).toBe(false);
    menuButton.click();
    fixture.detectChanges();
    expect(menuButton.getAttribute('aria-expanded')).toBe('true');
    expect(navigation.classList.contains('open')).toBe(true);
    menuButton.click();
    fixture.detectChanges();
    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    expect(navigation.classList.contains('open')).toBe(false);
  });

  it('offers persisted dark mode and dyslexia-friendly font preferences', () => {
    const fixture = TestBed.createComponent(AppShell);
    fixture.detectChanges();

    const toggle = fixture.nativeElement.querySelector(
      'button[aria-controls="accessibility-options"]',
    ) as HTMLButtonElement;
    toggle.click();
    fixture.detectChanges();

    const options = Array.from(
      fixture.nativeElement.querySelectorAll('#accessibility-options input'),
    ) as HTMLInputElement[];
    options[0].click();
    options[1].click();
    fixture.detectChanges();

    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(document.documentElement.dataset['readableFont']).toBe('dyslexia');
    expect(localStorage.getItem('weather-atlas-theme')).toBe('dark');
    expect(localStorage.getItem('weather-atlas-font')).toBe('dyslexia');
  });

  it('marks the active route in the primary navigation', async () => {
    const fixture = TestBed.createComponent(AppShell);
    const router = TestBed.inject(Router);

    fixture.detectChanges();
    await router.navigateByUrl('/weather');
    fixture.detectChanges();

    const links = fixture.nativeElement.querySelectorAll(
      'nav[aria-label="Main navigation"] a',
    ) as NodeListOf<HTMLAnchorElement>;
    const weatherLink = Array.from(links).find((link) => link.textContent?.trim() === 'Weather');

    expect(weatherLink?.getAttribute('aria-current')).toBe('page');
  });
});
