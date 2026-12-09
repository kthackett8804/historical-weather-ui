import { AsyncPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiAuthService } from '../../services/api-auth.service';

/** Angular class that implements account behavior. */
@Component({
  selector: 'app-account',
  imports: [AsyncPipe, RouterLink],
  template: `
    <section aria-labelledby="account-title">
      <header class="page-heading">
        <p class="eyebrow">WEATHER ATLAS</p>
        <h1 id="account-title">My Account</h1>
      </header>

      <div class="account-panel">
        @if (auth.isLoading$ | async) {
          <p class="account-message" role="status">Checking your account...</p>
        } @else if ((auth.isAuthenticated$ | async) && (auth.user$ | async); as user) {
          <div class="account-summary">
            <div class="account-mark" aria-hidden="true">
              {{ user.username.slice(0, 1).toUpperCase() }}
            </div>
            <div class="account-details">
              <p class="account-status">Signed in</p>
              <h2>{{ user.username }}</h2>
              @if (user.email) {
                <p>{{ user.email }}</p>
              }
            </div>
          </div>

          <div class="account-actions">
            <a class="profile-link" data-profile routerLink="/profile/me">View profile</a>
            <button type="button" class="sign-out" data-logout (click)="logout()">
              Sign out
            </button>
          </div>
        } @else {
          <div class="signed-out">
            <p class="account-status">Your weather account</p>
            <p class="account-message">
              Sign in to access your account and saved weather data.
            </p>
            <a class="profile-link" data-login routerLink="/login">Sign in</a>
          </div>
        }

        @if (logoutError()) {
          <p class="logout-error" role="alert">{{ logoutError() }}</p>
        }
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
    .page-heading {
      margin-bottom: 1.5rem;
    }
    .eyebrow {
      margin: 0 0 0.25rem;
      color: #536b87;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.08em;
    }
    h1 {
      margin: 0;
    }
    .account-panel {
      display: grid;
      gap: 1.5rem;
      max-width: 36rem;
      padding: 1.5rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: white;
    }
    .account-summary {
      display: flex;
      align-items: center;
      gap: 1rem;
      min-width: 0;
    }
    .account-mark {
      display: grid;
      flex: 0 0 3rem;
      width: 3rem;
      height: 3rem;
      place-items: center;
      border-radius: 50%;
      color: #164f9a;
      background: #eaf2fc;
      font-size: 1.25rem;
      font-weight: 700;
    }
    .account-details {
      min-width: 0;
    }
    .account-details h2,
    .signed-out h2 {
      margin: 0.25rem 0;
      color: #172b46;
      font-size: 1.125rem;
    }
    .account-details > p:last-child,
    .account-message {
      margin: 0;
      color: #536b87;
      overflow-wrap: anywhere;
    }
    .account-status {
      margin: 0;
      color: #536b87;
      font-size: 0.875rem;
      font-weight: 700;
    }
    .signed-out {
      display: grid;
      justify-items: start;
      gap: 0.5rem;
    }
    .account-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
      padding-top: 1rem;
      border-top: 1px solid #e3eaf3;
    }
    .profile-link,
    .sign-out {
      display: inline-flex;
      min-height: 2.75rem;
      align-items: center;
      justify-content: center;
      padding: 0.65rem 1rem;
      border: 1px solid #1d67c8;
      border-radius: 0.25rem;
      font: inherit;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
    }
    .profile-link {
      color: white;
      background: #1d67c8;
    }
    .profile-link:hover {
      background: #164f9a;
    }
    .sign-out {
      color: #1d67c8;
      background: white;
    }
    .sign-out:hover {
      background: #f2f6fb;
    }
    .logout-error {
      margin: 0;
      color: #a32121;
    }
    .profile-link:focus-visible,
    .sign-out:focus-visible {
      outline: 3px solid #1d67c8;
      outline-offset: 2px;
    }
    @media (max-width: 30rem) {
      .account-panel {
        padding: 1rem;
      }
      .account-actions {
        align-items: stretch;
        flex-direction: column;
      }
      .account-actions > * {
        width: 100%;
      }
    }
  `,
})
export class Account {
  /** auth used by this component or service; */
  protected readonly auth = inject(ApiAuthService);
  /** logout Error used by this component or service; */
  protected readonly logoutError = signal('');

  /**
   * Handles logout data or state.
   */
  protected logout(): void {
    this.logoutError.set('');
    this.auth.logout().subscribe({
      error: () =>
        this.logoutError.set(
          "You were signed out here, but we couldn't confirm it with the server.",
        ),
    });
  }
}
