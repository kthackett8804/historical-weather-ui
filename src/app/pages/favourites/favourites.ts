
import { AsyncPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiAuthService } from '../../services/api-auth.service';
import { ApiService } from '../../services/api.service';
import type { FavouriteLocation, UpdateFavouriteRequest } from '../../models';

/** Angular class that implements favourites behavior. */
@Component({
  selector: 'app-favourites',
  imports: [AsyncPipe, FormsModule, RouterLink],
  template: `
    <section aria-labelledby="favourites-title">
      <header class="page-heading">
        <p class="eyebrow">MY WEATHER</p>
        <h1 id="favourites-title">Favourites</h1>
        <p>Keep the places you care about close at hand.</p>
      </header>

      @if (auth.isLoading$ | async) {
        <p class="state-message" role="status">Checking your account...</p>
      } @else if (auth.isAuthenticated$ | async) {
        @if (loading()) {
          <p class="state-message" role="status">Loading favourite locations...</p>
        } @else if (error()) {
          <p class="state-message error" role="alert">{{ error() }}</p>
        } @else if (favourites().length) {
          <ul class="saved-list" aria-label="Saved favourite locations">
            @for (favourite of favourites(); track favourite._id) {
              <li class="saved-card">
                <div class="location-row">
                  <div class="location-mark" aria-hidden="true">
                    {{ favourite.location_name.slice(0, 1).toUpperCase() }}
                  </div>
                  <div class="location-meta">
                    <h2>{{ favourite.location_name }}</h2>
                    <p>{{ favourite.country }}</p>
                    @if (favourite.preferred) {
                      <span class="preferred-badge">Preferred</span>
                    }
                  </div>
                  <div class="favourite-actions">
                    <button
                      type="button"
                      class="secondary-button"
                      (click)="startEdit(favourite)"
                      [disabled]="savingFavouriteId() === favourite._id"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      class="danger-button"
                      (click)="deleteFavourite(favourite._id)"
                      [disabled]="deletingFavouriteId() === favourite._id"
                    >
                      {{ deletingFavouriteId() === favourite._id
                        ? 'Deleting...'
                        : 'Delete' }}
                    </button>
                  </div>
                </div>

                @if (editingFavouriteId() === favourite._id) {
                  <form class="location-form edit-form" (ngSubmit)="saveFavourite(favourite._id)">
                    <h3>Edit favourite</h3>

                    <label [for]="'edit-country-' + favourite._id">Country</label>
                    <input
                      [id]="'edit-country-' + favourite._id"
                      name="editCountry"
                      type="text"
                      maxlength="100"
                      [ngModel]="editCountry()"
                      (input)="onEditCountryInput($event)"
                      required
                    />

                    <label [for]="'edit-location-' + favourite._id">Location name</label>
                    <input
                      [id]="'edit-location-' + favourite._id"
                      name="editLocation"
                      type="text"
                      maxlength="100"
                      [ngModel]="editLocationName()"
                      (input)="onEditLocationInput($event)"
                      required
                    />

                    <label class="checkbox-label">
                      <input
                        name="editPreferred"
                        type="checkbox"
                        [ngModel]="editPreferred()"
                        (change)="onEditPreferredChange($event)"
                      />
                      Preferred location
                    </label>

                    <div class="favourite-actions">
                      <button
                        type="submit"
                        class="primary-button"
                        [disabled]="savingFavouriteId() === favourite._id"
                      >
                        {{ savingFavouriteId() === favourite._id
                          ? 'Saving...'
                          : 'Save changes' }}
                      </button>
                      <button type="button" class="secondary-button" (click)="cancelEdit()">
                        Cancel
                      </button>
                    </div>
                  </form>
                }
              </li>
            }
          </ul>
        } @else {
          <p class="empty-state" role="status">
            No favourite locations yet. Add one below to get started.
          </p>
        }

        @if (favouriteActionFeedback()) {
          <p class="action-feedback" role="status" aria-live="polite">
            {{ favouriteActionFeedback() }}
          </p>
        }

        <details class="create-panel">
          <summary>
            <span>Add a favourite location</span>
            <span class="summary-help">Save another place to your list</span>
          </summary>
          <form class="location-form" (ngSubmit)="submitFavourite()">
            <label for="favourite-country">Country</label>
            <input
              id="favourite-country"
              name="country"
              type="text"
              maxlength="100"
              [ngModel]="country"
              (input)="onCountryInput($event)"
              required
            />

            <label for="favourite-location">Location name</label>
            <input
              id="favourite-location"
              name="locationName"
              type="text"
              maxlength="100"
              [ngModel]="locationName"
              (input)="onLocationInput($event)"
              required
            />

            <label class="checkbox-label" for="favourite-preferred">
              <input
                id="favourite-preferred"
                name="preferred"
                type="checkbox"
                [ngModel]="preferred"
                (change)="onPreferredChange($event)"
              />
              Preferred location
            </label>

            <button type="submit" class="primary-button">Save favourite</button>
            <p class="form-feedback" role="status" aria-live="polite">
              {{ feedback() }}
            </p>
          </form>
        </details>

      } @else if (showWarning) {
        <div class="warning-backdrop" role="presentation">
          <div
            class="warning-popup"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="auth-warning-title"
          >
            <h2 id="auth-warning-title">Authentication required</h2>
            <p>You must be an authenticated user to view favourites.</p>

            <div class="actions">
              <button
                type="button"
                class="close-button"
                (click)="showWarning = false"
              >
                Close
              </button>

              <a routerLink="/login" class="login-link">Log in</a>
            </div>
          </div>
        </div>
      }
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

    h1,
    h2,
    h3 {
      margin: 0;
      color: #172b46;
    }

    .page-heading > p:last-child {
      margin: 0.5rem 0 0;
      color: #536b87;
    }

    .saved-list {
      display: grid;
      gap: 0.75rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .saved-card,
    .create-panel {
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: white;
    }

    .saved-card {
      padding: 1rem;
    }

    .location-row {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .location-mark {
      display: grid;
      flex: 0 0 2.75rem;
      width: 2.75rem;
      height: 2.75rem;
      place-items: center;
      border-radius: 50%;
      color: #164f9a;
      background: #eaf2fc;
      font-size: 1.125rem;
      font-weight: 700;
    }

    .location-meta {
      min-width: 0;
      flex: 1;
    }

    .location-meta h2 {
      font-size: 1rem;
    }

    .location-meta p {
      margin: 0.25rem 0 0;
      color: #536b87;
    }

    .preferred-badge {
      display: inline-block;
      margin-top: 0.5rem;
      padding: 0.2rem 0.5rem;
      border-radius: 999px;
      color: #245c3b;
      background: #eaf5ee;
      font-size: 0.75rem;
      font-weight: 700;
    }

    .favourite-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }

    .location-form {
      display: grid;
      gap: 0.5rem;
      max-width: 36rem;
      padding: 1rem;
    }

    .edit-form {
      margin-top: 1rem;
      padding: 1rem 0 0;
      border-top: 1px solid #e3eaf3;
    }

    .location-form h3 {
      margin-bottom: 0.25rem;
      font-size: 1rem;
    }

    input,
    button {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      font: inherit;
    }

    input:not([type='checkbox']) {
      width: 100%;
      border: 1px solid #b8c6d8;
      border-radius: 0.25rem;
      color: #172b46;
      background: white;
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-block: 0.5rem;
    }

    .checkbox-label input {
      width: 1rem;
      min-height: 1rem;
      margin: 0;
    }

    .primary-button,
    .secondary-button,
    .danger-button,
    .login-link {
      display: inline-flex;
      min-height: 2.75rem;
      align-items: center;
      justify-content: center;
      padding: 0.6rem 0.9rem;
      border: 1px solid transparent;
      border-radius: 0.25rem;
      font: inherit;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
    }

    .primary-button,
    .login-link {
      color: white;
      background: #1d67c8;
    }

    .primary-button:hover:not(:disabled),
    .login-link:hover {
      background: #164f9a;
    }

    .secondary-button {
      border-color: #b8c6d8;
      color: #1d4f87;
      background: white;
    }

    .secondary-button:hover:not(:disabled) {
      background: #f2f6fb;
    }

    .danger-button {
      color: #a32121;
      background: white;
    }

    .danger-button:hover:not(:disabled) {
      border-color: #e6bcbc;
      background: #fff7f7;
    }

    button:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }

    button:focus-visible,
    input:focus-visible,
    .login-link:focus-visible,
    summary:focus-visible {
      outline: 3px solid #1d67c8;
      outline-offset: 2px;
    }

    .create-panel {
      margin-top: 1.5rem;
    }

    .create-panel summary {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.25rem 1rem;
      padding: 1rem;
      color: #172b46;
      font-weight: 700;
      cursor: pointer;
      list-style-position: inside;
    }

    .summary-help {
      color: #536b87;
      font-size: 0.875rem;
      font-weight: 400;
    }

    .form-feedback {
      margin: 0;
      color: #536b87;
    }

    .action-feedback {
      margin: 1rem 0 0;
      color: #245c3b;
    }

    .state-message,
    .empty-state {
      margin: 0;
      padding: 1rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      color: #536b87;
      background: white;
    }

    .state-message.error {
      border-color: #e6bcbc;
      color: #a32121;
      background: #fff7f7;
    }

    .warning-backdrop {
      position: fixed;
      z-index: 20;
      inset: 0;
      display: grid;
      place-items: center;
      padding: 1rem;
      background: rgb(23 43 70 / 55%);
    }

    .warning-popup {
      width: min(100%, 24rem);
      padding: 1.25rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: white;
      box-shadow: 0 0.75rem 2rem rgb(23 43 70 / 25%);
    }

    .warning-popup h2 {
      margin: 0 0 0.5rem;
    }

    .warning-popup p {
      margin: 0;
      color: #536b87;
    }

    .warning-popup .actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      margin-top: 1.25rem;
    }

    .close-button {
      border: 1px solid #b8c6d8;
      border-radius: 0.25rem;
      color: #1d67c8;
      background: white;
    }

    @media (max-width: 40rem) {
      .location-row {
        align-items: flex-start;
        flex-wrap: wrap;
      }

      .favourite-actions {
        width: 100%;
        margin-left: calc(2.75rem + 1rem);
      }

      .favourite-actions button {
        flex: 1;
      }
    }
  `,
})
export class Favourites implements OnInit {
  /** auth used by this component or service; */
  protected readonly auth = inject(ApiAuthService);
  /** api used by this component or service; */
  private readonly api = inject(ApiService);

  /** show Warning used by this component or service; */
  protected showWarning =
    inject(ActivatedRoute).snapshot.queryParamMap.get('authRequired') === 'true';

  /** favourites used by this component or service; */
  protected favourites = signal<FavouriteLocation[]>([]);
  /** loading used by this component or service; */
  protected loading = signal(false);
  /** error used by this component or service; */
  protected error = signal('');

  /** country used by this component or service; */
  protected country = '';
  /** location Name used by this component or service; */
  protected locationName = '';
  /** preferred used by this component or service; */
  protected preferred = false;
  /** feedback used by this component or service; */
  protected feedback = signal('');

  // Edit favourite state
  /** editing Favourite Id used by this component or service; */
  protected editingFavouriteId = signal<string | null>(null);
  /** edit Country used by this component or service; */
  protected editCountry = signal('');
  /** edit Location Name used by this component or service; */
  protected editLocationName = signal('');
  /** edit Preferred used by this component or service; */
  protected editPreferred = signal(false);
  /** saving Favourite Id used by this component or service; */
  protected savingFavouriteId = signal<string | null>(null);

  // Delete favourite state
  /** deleting Favourite Id used by this component or service; */
  protected deletingFavouriteId = signal<string | null>(null);

  // Feedback for editing and deleting
  /** favourite Action Feedback used by this component or service; */
  protected favouriteActionFeedback = signal('');

  /**
   * Runs ng on init data or state.
   */
  ngOnInit(): void {
    /** Defines user Id for application use. */
const userId = this.auth.currentSession?.user_id;

    if (!userId) return;

    this.loading.set(true);

    this.api.getFavourites(userId).subscribe({
      next: (response) => {
        this.favourites.set(response.favourites);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(
          this.errorMessage(error, 'Unable to load favourite locations.')
        );
        this.loading.set(false);
      },
    });
  }

  // Start editing a favourite
  /**
   * Handles start edit data or state.
   * @param favourite The favourite value.
   */
  protected startEdit(favourite: FavouriteLocation): void {
    this.editingFavouriteId.set(favourite._id);
    this.editCountry.set(favourite.country);
    this.editLocationName.set(favourite.location_name);
    this.editPreferred.set(favourite.preferred);
    this.favouriteActionFeedback.set('');
  }

  /**
   * Handles cancel edit data or state.
   */
  protected cancelEdit(): void {
    this.editingFavouriteId.set(null);
    this.editCountry.set('');
    this.editLocationName.set('');
    this.editPreferred.set(false);
  }

  /**
   * Handles on edit country input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onEditCountryInput(event: Event): void {
    this.editCountry.set((event.target as HTMLInputElement).value);
  }

  /**
   * Handles on edit location input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onEditLocationInput(event: Event): void {
    this.editLocationName.set((event.target as HTMLInputElement).value);
  }

  /**
   * Handles on edit preferred change data or state.
   * @param event The UI event containing the updated value.
   */
  protected onEditPreferredChange(event: Event): void {
    this.editPreferred.set((event.target as HTMLInputElement).checked);
  }

  // Save the edited favourite using PATCH
  /**
   * Updates save favourite data or state.
   * @param favouriteId The favourite identifier.
   */
  protected saveFavourite(favouriteId: string): void {
    if (!this.editCountry().trim() || !this.editLocationName().trim()) {
      this.favouriteActionFeedback.set(
        'Enter a country and location name to continue.'
      );
      return;
    }

    /** Defines user Id for application use. */
const userId = this.auth.currentSession?.user_id;

    if (!userId) {
      this.favouriteActionFeedback.set(
        'Sign in again before updating a favourite.'
      );
      return;
    }

    /** Defines request for application use. */
const request: UpdateFavouriteRequest = {
      country: this.editCountry().trim(),
      location_name: this.editLocationName().trim(),
      preferred: this.editPreferred(),
    };

    this.savingFavouriteId.set(favouriteId);
    this.favouriteActionFeedback.set('');

    this.api.updateFavourite(userId, favouriteId, request).subscribe({
      next: () => {
        // Update the favourite in the list after a successful PATCH
        this.favourites.update((favourites) =>
          favourites.map((favourite) =>
            favourite._id === favouriteId
              ? { ...favourite, ...request }
              : favourite
          )
        );

        this.favouriteActionFeedback.set('Favourite updated successfully.');
        this.savingFavouriteId.set(null);
        this.cancelEdit();
      },
      error: (error: unknown) => {
        this.favouriteActionFeedback.set(
          this.errorMessage(error, 'Unable to update this favourite.')
        );
        this.savingFavouriteId.set(null);
      },
    });
  }

  // Delete a favourite using DELETE
  /**
   * Deletes delete favourite data or state.
   * @param favouriteId The favourite identifier.
   */
  protected deleteFavourite(favouriteId: string): void {
    /** Defines confirmed for application use. */
const confirmed = window.confirm(
      'Are you sure you want to delete this favourite location?'
    );

    if (!confirmed) return;

    /** Defines user Id for application use. */
const userId = this.auth.currentSession?.user_id;

    if (!userId) {
      this.favouriteActionFeedback.set(
        'Sign in again before deleting a favourite.'
      );
      return;
    }

    this.deletingFavouriteId.set(favouriteId);
    this.favouriteActionFeedback.set('');

    this.api.deleteFavourite(userId, favouriteId).subscribe({
      next: () => {
        // Remove the deleted favourite from the list
        this.favourites.update((favourites) =>
          favourites.filter((favourite) => favourite._id !== favouriteId)
        );

        // Close the edit form if it was editing the deleted favourite
        if (this.editingFavouriteId() === favouriteId) {
          this.cancelEdit();
        }

        this.favouriteActionFeedback.set('Favourite deleted successfully.');
        this.deletingFavouriteId.set(null);
      },
      error: (error: unknown) => {
        this.favouriteActionFeedback.set(
          this.errorMessage(error, 'Unable to delete this favourite.')
        );
        this.deletingFavouriteId.set(null);
      },
    });
  }

  // Existing create favourite functionality
  /**
   * Handles on country input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onCountryInput(event: Event): void {
    this.country = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on location input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onLocationInput(event: Event): void {
    this.locationName = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on preferred change data or state.
   * @param event The UI event containing the updated value.
   */
  protected onPreferredChange(event: Event): void {
    this.preferred = (event.target as HTMLInputElement).checked;
  }

  /**
   * Creates submit favourite data or state.
   */
  protected submitFavourite(): void {
    if (!this.country.trim() || !this.locationName.trim()) {
      this.feedback.set('Enter a country and location name to continue.');
      return;
    }

    /** Defines user Id for application use. */
const userId = this.auth.currentSession?.user_id;

    if (!userId) {
      this.feedback.set('Sign in again before saving a favourite location.');
      return;
    }

    this.feedback.set('');

    this.api.createFavourite(userId, {
      country: this.country.trim(),
      location_name: this.locationName.trim(),
      preferred: this.preferred,
    }).subscribe({
      next: (response) => {
        this.favourites.update((favourites) => [
          ...favourites,
          response.location,
        ]);
        this.feedback.set('Favourite location saved.');
      },
      error: (error: unknown) => {
        this.feedback.set(
          this.errorMessage(error, 'Unable to save this favourite location.')
        );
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
    return error instanceof HttpErrorResponse
      ? error.error?.message ?? fallback
      : fallback;
  }
}
