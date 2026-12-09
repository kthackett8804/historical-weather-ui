import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TokenExpiration } from '../../components/token-expiration/token-expiration';
import { ApiAuthService } from '../../services/api-auth.service';

/** Angular class that implements app Shell behavior. */
@Component({
  selector: 'app-shell',
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, TokenExpiration],
  template: `
    <header>
      <a class="brand" routerLink="/" aria-label="Weather Atlas dashboard">☁ Weather Atlas</a>
      <nav class="quick-links" aria-label="Quick links">
        <a routerLink="/weather">Explore</a>
        <a routerLink="/analytics">Analyse</a>
        <a routerLink="/comparison">Compare</a>
      </nav>
      <div class="accessibility-menu" (keydown.escape)="accessibilityOpen.set(false)">
        <button
          type="button"
          class="accessibility-toggle"
          aria-controls="accessibility-options"
          [attr.aria-expanded]="accessibilityOpen()"
          (click)="accessibilityOpen.set(!accessibilityOpen())"
        >
          <span aria-hidden="true">Aa</span>
          <span class="accessibility-label">Accessibility</span>
        </button>
        @if (accessibilityOpen()) {
          <div id="accessibility-options" class="accessibility-options" role="group" aria-label="Accessibility options">
            <label>
              <input
                type="checkbox"
                [checked]="darkMode()"
                (change)="toggleDarkMode($event)"
              />
              <span>Dark mode</span>
            </label>
            <label>
              <input
                type="checkbox"
                [checked]="dyslexiaFont()"
                (change)="toggleDyslexiaFont($event)"
              />
              <span>Dyslexia-friendly font</span>
            </label>
          </div>
        }
      </div>
      @if (!(auth.isLoading$ | async)) {
        @if (auth.isAuthenticated$ | async) {
          <button type="button" class="auth-button" (click)="logout()">Log out</button>
        } @else {
          <a class="auth-button" routerLink="/login">Log in</a>
        }
      }
      @if (auth.error$ | async; as error) {
        <p role="alert">{{ error }}</p>
      }
      <button
        class="menu-toggle"
        type="button"
        aria-controls="primary-navigation"
        [attr.aria-expanded]="menuOpen"
        [attr.aria-label]="menuOpen ? 'Close navigation' : 'Open navigation'"
        (click)="menuOpen = !menuOpen"
      >
        <span aria-hidden="true">{{ menuOpen ? '×' : '☰' }}</span>
      </button>
    </header>
    <app-token-expiration />
    <div class="layout">
      <aside id="primary-navigation" [class.open]="menuOpen">
        <nav aria-label="Main navigation">
          @for (link of navLinks; track link.path) {
            <a
              [routerLink]="link.path"
              routerLinkActive="active"
              ariaCurrentWhenActive="page"
              [routerLinkActiveOptions]="{ exact: link.exact }"
              (click)="menuOpen = false"
              >{{ link.label }}</a
            >
          }
        </nav>
      </aside>
      <main><router-outlet /></main>
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-height: 100vh;
      color: #172b46;
      background: #f3f6fb;
      font-family: Arial, sans-serif;
    }
    :host-context(html[data-theme='dark']) {
      color: #e8eef7;
      background: #0f1720;
    }
    :host-context(html[data-readable-font='dyslexia']) {
      font-family: var(
        --readable-font,
        'OpenDyslexic',
        'Lexend',
        'Atkinson Hyperlegible',
        'Trebuchet MS',
        Verdana,
        sans-serif
      );
      line-height: 1.65;
      letter-spacing: 0.025em;
      word-spacing: 0.08em;
    }
    header {
      display: flex;
      min-height: 3.75rem;
      align-items: center;
      gap: 1.5rem;
      padding: 0.5rem 1.25rem;
      color: white;
      background: #142b48;
    }
    a {
      color: inherit;
      text-decoration: none;
    }
    .brand {
      font-size: 1.2rem;
      font-weight: 700;
    }
    .quick-links {
      display: flex;
      gap: 1.25rem;
      margin-left: auto;
    }
    .accessibility-menu {
      position: relative;
    }
    .accessibility-toggle {
      display: inline-flex;
      min-height: 2.75rem;
      align-items: center;
      gap: 0.5rem;
      padding: 0.65rem 0.75rem;
      border: 1px solid #a9bdd5;
      border-radius: 0.25rem;
      color: white;
      background: transparent;
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    .accessibility-options {
      position: absolute;
      z-index: 10;
      top: calc(100% + 0.5rem);
      right: 0;
      display: grid;
      width: 14.5rem;
      gap: 0.25rem;
      padding: 0.5rem;
      border: 1px solid #a9bdd5;
      border-radius: 0.375rem;
      color: #172b46;
      background: white;
      box-shadow: 0 0.5rem 1.5rem rgb(15 35 60 / 20%);
    }
    .accessibility-options label {
      display: flex;
      min-height: 2.75rem;
      align-items: center;
      gap: 0.75rem;
      padding: 0.5rem 0.75rem;
      border-radius: 0.25rem;
      cursor: pointer;
    }
    .accessibility-options label:hover {
      background: #edf3fa;
    }
    .accessibility-options input {
      width: 1.125rem;
      height: 1.125rem;
      margin: 0;
      accent-color: #1d67c8;
    }
    .menu-toggle {
      display: none;
    }
    .auth-button {
      min-height: 2.75rem;
      padding: 0.65rem 0.75rem;
      border: 1px solid #a9bdd5;
      border-radius: 0.25rem;
      color: white;
      background: transparent;
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    .layout {
      display: grid;
      min-height: calc(100vh - 3.75rem);
      grid-template-columns: 14rem minmax(0, 1fr);
    }
    aside {
      padding: 1rem 0.75rem;
      color: white;
      background: #142b48;
    }
    aside nav {
      display: grid;
      gap: 0.25rem;
    }
    aside a {
      padding: 0.75rem;
      border-radius: 0.25rem;
    }
    aside a:hover {
      background: #25466f;
    }
    aside a.active {
      background: #1d67c8;
      font-weight: 700;
    }
    main {
      min-width: 0;
      padding: clamp(1rem, 2.5vw, 2rem);
    }
    a:focus-visible,
    button:focus-visible {
      outline: 3px solid #ffd66b;
      outline-offset: 3px;
    }
    @media (max-width: 48rem) {
      .layout {
        display: block;
      }
      .menu-toggle {
        display: block;
        min-width: 2.75rem;
        min-height: 2.75rem;
        margin-left: auto;
        color: white;
        background: transparent;
        border: 1px solid #6f89a8;
        border-radius: 0.25rem;
      }
      aside {
        position: fixed;
        z-index: 3;
        inset: 3.75rem auto 0 0;
        width: min(18rem, 86vw);
        visibility: hidden;
        transform: translateX(-100%);
        transition: transform 160ms ease;
      }
      aside.open {
        visibility: visible;
        transform: translateX(0);
      }
      main {
        padding: 1rem;
      }
    }
    @media (max-width: 30rem) {
      .quick-links {
        display: none;
      }
      .accessibility-label {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
      }
      .accessibility-options {
        right: -3.25rem;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      aside {
        transition: none;
      }
    }
  `,
})
export class AppShell {
  /** auth used by this component or service; */
  protected readonly auth = inject(ApiAuthService);
  /** document used by this component or service; */
  private readonly document = inject(DOCUMENT);
  /** menu Open used by this component or service; */
  protected menuOpen = false;
  /** accessibility Open used by this component or service; */
  protected readonly accessibilityOpen = signal(false);
  /** dark Mode used by this component or service; */
  protected readonly darkMode = signal(false);
  /** dyslexia Font used by this component or service; */
  protected readonly dyslexiaFont = signal(false);
  /** all Nav Links used by this component or service; */
  private readonly allNavLinks = [
    { label: 'Dashboard', path: '/', exact: true },
    { label: 'Weather', path: '/weather', exact: false },
    { label: 'Analytics', path: '/analytics', exact: false },
    { label: 'My Weather', path: '/favourites', exact: false },
    { label: 'Compare', path: '/comparison', exact: false },
    { label: 'My Account', path: '/account', exact: false },
    { label: 'Admin', path: '/admin/users', exact: false },
  ];

  /**
   * Runs nav links data or state.
   * @returns The result of the operation.
   */
  protected get navLinks(): typeof this.allNavLinks {
    return this.allNavLinks;
  }

  /**
   * Initializes the component or service.
   */
  constructor() {
    /** Defines storage for application use. */
const storage = this.document.defaultView?.localStorage;
    /** Defines saved Theme for application use. */
const savedTheme = storage?.getItem('weather-atlas-theme');
    /** Defines saved Font for application use. */
const savedFont = storage?.getItem('weather-atlas-font');

    this.darkMode.set(savedTheme === 'dark');
    this.dyslexiaFont.set(savedFont === 'dyslexia');
    this.applyPreferences();
  }

  /**
   * Updates toggle dark mode data or state.
   * @param event The UI event containing the updated value.
   */
  protected toggleDarkMode(event: Event): void {
    /** Defines enabled for application use. */
const enabled = (event.target as HTMLInputElement).checked;
    this.darkMode.set(enabled);
    this.applyPreferences();
    this.document.defaultView?.localStorage.setItem(
      'weather-atlas-theme',
      enabled ? 'dark' : 'light',
    );
  }

  /**
   * Updates toggle dyslexia font data or state.
   * @param event The UI event containing the updated value.
   */
  protected toggleDyslexiaFont(event: Event): void {
    /** Defines enabled for application use. */
const enabled = (event.target as HTMLInputElement).checked;
    this.dyslexiaFont.set(enabled);
    this.applyPreferences();
    this.document.defaultView?.localStorage.setItem(
      'weather-atlas-font',
      enabled ? 'dyslexia' : 'standard',
    );
  }

  /**
   * Runs apply preferences data or state.
   */
  private applyPreferences(): void {
    /** Defines root for application use. */
const root = this.document.documentElement;
    root.dataset['theme'] = this.darkMode() ? 'dark' : 'light';
    root.dataset['readableFont'] = this.dyslexiaFont() ? 'dyslexia' : 'standard';
  }

  /**
   * Handles logout data or state.
   */
  protected logout(): void {
    this.auth.logout().subscribe({ error: () => undefined });
  }
}