
import { AsyncPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiAuthService } from '../../services/api-auth.service';
import { ApiService } from '../../services/api.service';
import type { FavouriteLocation, UpdateFavouriteRequest } from '../../models';

@Component({
  selector: 'app-favourites',
  imports: [AsyncPipe, FormsModule, RouterLink],
  template: `
    <section aria-labelledby="favourites-title">
      <h1 id="favourites-title">Favourites</h1>

      @if (auth.isLoading$ | async) {
        <p role="status">Loading authentication...</p>
      } @else if (auth.isAuthenticated$ | async) {

        @if (loading()) {
          <p role="status">Loading favourite locations...</p>
        } @else if (error()) {
          <p role="alert">{{ error() }}</p>
        } @else if (favourites().length) {
          <ul aria-label="Saved favourite locations">
            @for (favourite of favourites(); track favourite._id) {
              <li>
                <strong>
                  {{ favourite.location_name }}, {{ favourite.country }}
                </strong>

                @if (favourite.preferred) {
                  <span> · Preferred</span>
                }

                <div class="favourite-actions">
                  <button
                    type="button"
                    (click)="viewFavourite(favourite._id)"
                    [disabled]="loadingFavouriteId() === favourite._id"
                  >
                    {{ loadingFavouriteId() === favourite._id
                      ? 'Loading...'
                      : 'View details' }}
                  </button>

                  <button
                    type="button"
                    (click)="startEdit(favourite)"
                    [disabled]="savingFavouriteId() === favourite._id"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    (click)="deleteFavourite(favourite._id)"
                    [disabled]="deletingFavouriteId() === favourite._id"
                  >
                    {{ deletingFavouriteId() === favourite._id
                      ? 'Deleting...'
                      : 'Delete' }}
                  </button>
                </div>

                @if (editingFavouriteId() === favourite._id) {
                  <form (ngSubmit)="saveFavourite(favourite._id)">
                    <h3>Edit favourite location</h3>

                    <label [for]="'edit-country-' + favourite._id">
                      Country
                    </label>
                    <input
                      [id]="'edit-country-' + favourite._id"
                      name="editCountry"
                      type="text"
                      maxlength="100"
                      [ngModel]="editCountry()"
                      (input)="onEditCountryInput($event)"
                      required
                    />

                    <label [for]="'edit-location-' + favourite._id">
                      Location name
                    </label>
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
                        [disabled]="savingFavouriteId() === favourite._id"
                      >
                        {{ savingFavouriteId() === favourite._id
                          ? 'Saving...'
                          : 'Save changes' }}
                      </button>

                      <button
                        type="button"
                        (click)="cancelEdit()"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                }
              </li>
            }
          </ul>
        } @else {
          <p role="status">No favourite locations have been saved.</p>
        }

        @if (favouriteActionFeedback()) {
          <p role="status" aria-live="polite">
            {{ favouriteActionFeedback() }}
          </p>
        }

        <!-- Individual favourite details -->
        @if (favouriteDetailsLoading()) {
          <p role="status">Loading favourite details...</p>
        }

        @if (favouriteDetailsError()) {
          <p role="alert">{{ favouriteDetailsError() }}</p>
        }

        @if (selectedFavourite()) {
          <section aria-labelledby="favourite-details-title">
            <h2 id="favourite-details-title">Favourite details</h2>

            <dl>
              <dt>ID</dt>
              <dd>{{ selectedFavourite()!._id }}</dd>

              <dt>Location</dt>
              <dd>{{ selectedFavourite()!.location_name }}</dd>

              <dt>Country</dt>
              <dd>{{ selectedFavourite()!.country }}</dd>

              <dt>Preferred</dt>
              <dd>
                {{ selectedFavourite()!.preferred ? 'Yes' : 'No' }}
              </dd>
            </dl>

            <button
              type="button"
              (click)="closeFavouriteDetails()"
            >
              Close details
            </button>
          </section>
        }

        <!-- Existing create favourite form -->
        <section aria-labelledby="favourite-form-title">
          <h2 id="favourite-form-title">
            Add or update a favourite location
          </h2>

          <form (ngSubmit)="submitFavourite()">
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

            <button type="submit">Save favourite</button>

            <p class="form-feedback" role="status" aria-live="polite">
              {{ feedback() }}
            </p>
          </form>
        </section>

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

    form {
      display: grid;
      gap: 0.75rem;
      max-width: 32rem;
      margin-block: 1.5rem;
    }

    input, button {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      font: inherit;
    }

    li {
      margin-block: 1rem;
    }

    .favourite-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-block: 0.75rem;
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .checkbox-label input {
      min-height: auto;
    }

    .form-feedback {
      margin: 0;
    }

    dl {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: 0.5rem 1rem;
    }

    dt {
      font-weight: 700;
    }

    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }

    section section {
      margin-block: 1.5rem;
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

    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      margin-top: 1.25rem;
    }

    button, .login-link {
      min-height: 2.75rem;
      padding: 0.65rem 0.75rem;
      border: 1px solid #1d67c8;
      border-radius: 0.25rem;
      font: inherit;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
    }

    button:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }

    .close-button {
      color: #1d67c8;
      background: white;
    }

    .login-link {
      color: white;
      background: #1d67c8;
    }
  `,
})
export class Favourites implements OnInit {
  protected readonly auth = inject(ApiAuthService);
  private readonly api = inject(ApiService);

  protected showWarning =
    inject(ActivatedRoute).snapshot.queryParamMap.get('authRequired') === 'true';

  protected favourites = signal<FavouriteLocation[]>([]);
  protected loading = signal(false);
  protected error = signal('');

  protected country = '';
  protected locationName = '';
  protected preferred = false;
  protected feedback = signal('');

  // View favourite state
  protected selectedFavourite = signal<FavouriteLocation | null>(null);
  protected loadingFavouriteId = signal<string | null>(null);
  protected favouriteDetailsLoading = signal(false);
  protected favouriteDetailsError = signal('');

  // Edit favourite state
  protected editingFavouriteId = signal<string | null>(null);
  protected editCountry = signal('');
  protected editLocationName = signal('');
  protected editPreferred = signal(false);
  protected savingFavouriteId = signal<string | null>(null);

  // Delete favourite state
  protected deletingFavouriteId = signal<string | null>(null);

  // Feedback for editing and deleting
  protected favouriteActionFeedback = signal('');

  ngOnInit(): void {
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

  // Retrieve an individual favourite
  protected viewFavourite(favouriteId: string): void {
    const userId = this.auth.currentSession?.user_id;

    if (!userId) {
      this.favouriteDetailsError.set(
        'Sign in again to retrieve a favourite.'
      );
      return;
    }

    this.loadingFavouriteId.set(favouriteId);
    this.favouriteDetailsLoading.set(true);
    this.favouriteDetailsError.set('');
    this.selectedFavourite.set(null);

    this.api.getFavourite(userId, favouriteId).subscribe({
      next: (response) => {
        this.selectedFavourite.set(response.location);
        this.favouriteDetailsLoading.set(false);
        this.loadingFavouriteId.set(null);
      },
      error: (error: unknown) => {
        this.favouriteDetailsError.set(
          this.errorMessage(error, 'Unable to retrieve this favourite.')
        );
        this.favouriteDetailsLoading.set(false);
        this.loadingFavouriteId.set(null);
      },
    });
  }

  protected closeFavouriteDetails(): void {
    this.selectedFavourite.set(null);
    this.favouriteDetailsError.set('');
  }

  // Start editing a favourite
  protected startEdit(favourite: FavouriteLocation): void {
    this.editingFavouriteId.set(favourite._id);
    this.editCountry.set(favourite.country);
    this.editLocationName.set(favourite.location_name);
    this.editPreferred.set(favourite.preferred);
    this.favouriteActionFeedback.set('');
  }

  protected cancelEdit(): void {
    this.editingFavouriteId.set(null);
    this.editCountry.set('');
    this.editLocationName.set('');
    this.editPreferred.set(false);
  }

  protected onEditCountryInput(event: Event): void {
    this.editCountry.set((event.target as HTMLInputElement).value);
  }

  protected onEditLocationInput(event: Event): void {
    this.editLocationName.set((event.target as HTMLInputElement).value);
  }

  protected onEditPreferredChange(event: Event): void {
    this.editPreferred.set((event.target as HTMLInputElement).checked);
  }

  // Save the edited favourite using PATCH
  protected saveFavourite(favouriteId: string): void {
    if (!this.editCountry().trim() || !this.editLocationName().trim()) {
      this.favouriteActionFeedback.set(
        'Enter a country and location name to continue.'
      );
      return;
    }

    const userId = this.auth.currentSession?.user_id;

    if (!userId) {
      this.favouriteActionFeedback.set(
        'Sign in again before updating a favourite.'
      );
      return;
    }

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

        // Also update the details panel if this favourite is selected
        if (this.selectedFavourite()?._id === favouriteId) {
          this.selectedFavourite.update((favourite) =>
            favourite ? { ...favourite, ...request } : null
          );
        }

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
  protected deleteFavourite(favouriteId: string): void {
    const confirmed = window.confirm(
      'Are you sure you want to delete this favourite location?'
    );

    if (!confirmed) return;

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

        // Close the details panel if it was showing the deleted favourite
        if (this.selectedFavourite()?._id === favouriteId) {
          this.closeFavouriteDetails();
        }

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
  protected onCountryInput(event: Event): void {
    this.country = (event.target as HTMLInputElement).value;
  }

  protected onLocationInput(event: Event): void {
    this.locationName = (event.target as HTMLInputElement).value;
  }

  protected onPreferredChange(event: Event): void {
    this.preferred = (event.target as HTMLInputElement).checked;
  }

  protected submitFavourite(): void {
    if (!this.country.trim() || !this.locationName.trim()) {
      this.feedback.set('Enter a country and location name to continue.');
      return;
    }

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

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof HttpErrorResponse
      ? error.error?.message ?? fallback
      : fallback;
  }
}
