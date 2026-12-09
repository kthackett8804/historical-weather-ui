import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import type { UpdateUserRequest, User } from '../../models';
import { ApiAuthService } from '../../services/api-auth.service';
import { ApiService } from '../../services/api.service';
import { ValidationService } from '../../services/validation.service';

/** Angular class that implements profile behavior. */
@Component({
  selector: 'app-profile',
  imports: [FormsModule],
  template: `
    <section aria-labelledby="profile-title">
      <h1 id="profile-title">Profile</h1>
      @if (loading()) {
        <p role="status">Loading profile...</p>
      } @else if (error()) {
        <p role="alert">{{ error() }}</p>
      } @else if (user(); as profile) {
        <p>Account role: {{ profile.role }}</p>
        <form (ngSubmit)="saveProfile()">
          <label for="profile-username">Username</label>
          <input id="profile-username" name="username" type="text" required maxlength="20"
            [ngModel]="username" (input)="onUsernameInput($event)" />
          <label for="profile-email">Email</label>
          <input id="profile-email" name="email" type="email" required maxlength="254"
            [ngModel]="email" (input)="onEmailInput($event)" />
          <button type="submit" [disabled]="saving()">Save profile</button>
          <p role="status" aria-live="polite">{{ feedback() }}</p>
        </form>
      } @else {
        <p role="status">No profile is available.</p>
      }
    </section>
  `,
  styles: `
    :host { display: block; }
    form { display: grid; gap: 0.75rem; max-width: 32rem; margin-block: 1.5rem; }
    input, button { min-height: 2.75rem; padding: 0.5rem 0.75rem; font: inherit; }
    form p { margin: 0; }
  `,
})
export class Profile implements OnInit {
  /** route used by this component or service; */
  private readonly route = inject(ActivatedRoute);
  /** auth used by this component or service; */
  private readonly auth = inject(ApiAuthService);
  /** api used by this component or service; */
  private readonly api = inject(ApiService);
  /** validation used by this component or service; */
  private readonly validation = inject(ValidationService);
  /** user used by this component or service; */
  protected user = signal<User | null>(null);
  /** loading used by this component or service; */
  protected loading = signal(false);
  /** saving used by this component or service; */
  protected saving = signal(false);
  /** error used by this component or service; */
  protected error = signal('');
  /** feedback used by this component or service; */
  protected feedback = signal('');
  /** username used by this component or service; */
  protected username = '';
  /** email used by this component or service; */
  protected email = '';
  /** user Id used by this component or service; */
  private userId: string | null = null;

  /**
   * Runs ng on init data or state.
   */
  ngOnInit(): void {
    /** Defines route User Id for application use. */
const routeUserId = this.route.snapshot.paramMap.get('userId');
    this.userId = routeUserId === 'me' ? this.auth.currentSession?.user_id ?? null : routeUserId;
    if (!this.userId) {
      this.error.set('Sign in again to load your profile.');
      return;
    }

    this.loading.set(true);
    this.api.getUser(this.userId).subscribe({
      next: (response) => {
        this.user.set(response.user);
        this.username = response.user.username;
        this.email = response.user.email;
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(this.errorMessage(error, 'Unable to load this profile.'));
        this.loading.set(false);
      },
    });
  }

  /**
   * Handles on username input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onUsernameInput(event: Event): void {
    this.username = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on email input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onEmailInput(event: Event): void {
    this.email = (event.target as HTMLInputElement).value;
  }

  /**
   * Updates save profile data or state.
   */
  protected saveProfile(): void {
    /** Defines profile for application use. */
const profile = this.user();
    if (!this.userId || !profile) return;

    /** Defines username for application use. */
const username = this.validation.validateUsername(this.username);
    /** Defines email for application use. */
const email = this.validation.validateEmail(this.email);
    if (!username.valid || !email.valid) {
      this.feedback.set(username.error ?? email.error ?? 'Check your profile details.');
      return;
    }

    /** Defines request for application use. */
const request: UpdateUserRequest = {};
    if (this.username.trim() !== profile.username) request.username = this.username.trim();
    if (this.email.trim() !== profile.email) request.email = this.email.trim();
    if (!Object.keys(request).length) {
      this.feedback.set('No profile changes to save.');
      return;
    }

    this.saving.set(true);
    this.feedback.set('');
    this.api.updateUser(this.userId, request).subscribe({
      next: () => {
        this.user.update((current) => current ? {
          ...current,
          username: this.username.trim(),
          email: this.email.trim(),
        } : current);
        this.feedback.set('Profile updated.');
        this.saving.set(false);
      },
      error: (error: unknown) => {
        this.feedback.set(this.errorMessage(error, 'Unable to save profile changes.'));
        this.saving.set(false);
      },
    });
  }

  /**
   * Runs error message data or state.
   * @param error The error value.
   * @param fallback The fallback value.
   * @returns The result of the operation.
   */
  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof HttpErrorResponse ? error.error?.message ?? fallback : fallback;
  }
}
