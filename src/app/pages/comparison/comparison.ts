
import { AsyncPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TemperatureColor } from '../../components/temperature-color/temperature-color';
import type {
  ComparisonArea,
  CountryComparison,
  UpdateComparisonAreaRequest,
} from '../../models';
import { ApiAuthService } from '../../services/api-auth.service';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-comparison',
  imports: [AsyncPipe, FormsModule, RouterLink, TemperatureColor],
  template: `
    <section aria-labelledby="comparison-title">
      <h1 id="comparison-title">Comparison</h1>

      @if (auth.isLoading$ | async) {
        <p role="status">Loading authentication...</p>
      } @else if (auth.isAuthenticated$ | async) {

        @if (loading()) {
          <p role="status">Loading comparison areas...</p>
        } @else if (error()) {
          <p role="alert">{{ error() }}</p>
        } @else if (areas().length) {
          <ul aria-label="Saved comparison areas">
            @for (area of areas(); track area._id) {
              <li>
                <strong>{{ area.label }}</strong>:
                {{ area.location_name }}, {{ area.country }}

                <button
                  type="button"
                  (click)="viewComparisonArea(area._id)"
                  [disabled]="loadingAreaId() === area._id"
                >
                  {{ loadingAreaId() === area._id
                    ? 'Loading...'
                    : 'View details' }}
                </button>

                <button
                  type="button"
                  (click)="editComparisonArea(area)"
                  [disabled]="updatingArea() || deletingAreaId() === area._id"
                >
                  Edit
                </button>

                <button
                  type="button"
                  (click)="deleteComparisonArea(area._id)"
                  [disabled]="deletingAreaId() === area._id || updatingArea()"
                >
                  {{ deletingAreaId() === area._id
                    ? 'Deleting...'
                    : 'Delete' }}
                </button>
              </li>
            }
          </ul>
        } @else {
          <p role="status">No comparison areas have been saved.</p>
        }

        @if (deleteError()) {
          <p role="alert">{{ deleteError() }}</p>
        }

        <!-- Individual comparison area details -->
        @if (areaDetailsLoading()) {
          <p role="status">Loading comparison area details...</p>
        }

        @if (areaDetailsError()) {
          <p role="alert">{{ areaDetailsError() }}</p>
        }

        @if (selectedArea()) {
          <section aria-labelledby="area-details-title">
            <h2 id="area-details-title">Comparison area details</h2>

            <dl>
              <dt>ID</dt>
              <dd>{{ selectedArea()!._id }}</dd>

              <dt>Label</dt>
              <dd>{{ selectedArea()!.label }}</dd>

              <dt>Location</dt>
              <dd>{{ selectedArea()!.location_name }}</dd>

              <dt>Country</dt>
              <dd>{{ selectedArea()!.country }}</dd>
            </dl>

            <button
              type="button"
              (click)="closeAreaDetails()"
            >
              Close details
            </button>
          </section>
        }

        <!-- Edit comparison area form -->
        @if (editingAreaId()) {
          <section aria-labelledby="edit-area-title">
            <h2 id="edit-area-title">Edit comparison area</h2>

            <form (ngSubmit)="saveComparisonArea()">
              <label for="edit-label">Label</label>
              <input
                id="edit-label"
                name="editLabel"
                type="text"
                maxlength="100"
                [ngModel]="editLabel()"
                (ngModelChange)="editLabel.set($event)"
                required
              />

              <label for="edit-location">Location name</label>
              <input
                id="edit-location"
                name="editLocationName"
                type="text"
                maxlength="100"
                [ngModel]="editLocationName()"
                (ngModelChange)="editLocationName.set($event)"
                required
              />

              <label for="edit-country">Country</label>
              <input
                id="edit-country"
                name="editCountry"
                type="text"
                maxlength="100"
                [ngModel]="editCountry()"
                (ngModelChange)="editCountry.set($event)"
                required
              />

              @if (updateError()) {
                <p role="alert">{{ updateError() }}</p>
              }

              <button type="submit" [disabled]="updatingArea()">
                {{ updatingArea() ? 'Saving...' : 'Save changes' }}
              </button>

              <button
                type="button"
                (click)="cancelEdit()"
                [disabled]="updatingArea()"
              >
                Cancel
              </button>
            </form>
          </section>
        }

        @if (updateFeedback()) {
          <p role="status">{{ updateFeedback() }}</p>
        }

        <!-- Existing country comparison functionality -->
        <button
          type="button"
          data-compare
          (click)="compareCountries()"
          [disabled]="loading() || !canCompare()"
        >
          Compare saved countries
        </button>

        @if (comparison().length) {
          <section aria-labelledby="comparison-results-title">
            <h2 id="comparison-results-title">Country comparison</h2>

            <ul>
              @for (country of comparison(); track country.country) {
                <li>
                  {{ country.country }}:
                  average <app-temperature-color [temperature]="country.avg_temperature" /> across
                  {{ country.records }} records
                </li>
              }
            </ul>
          </section>
        }

        <!-- Existing create comparison area form -->
        <section aria-labelledby="comparison-form-title">
          <h2 id="comparison-form-title">Add a comparison area</h2>

          <form (ngSubmit)="submitComparisonArea()">
            <label for="comparison-country">Country</label>
            <input
              id="comparison-country"
              name="country"
              type="text"
              maxlength="100"
              [ngModel]="country"
              (input)="onCountryInput($event)"
              required
            />

            <label for="comparison-location">Location name</label>
            <input
              id="comparison-location"
              name="locationName"
              type="text"
              maxlength="100"
              [ngModel]="locationName"
              (input)="onLocationInput($event)"
              required
            />

            <label for="comparison-label">Label</label>
            <input
              id="comparison-label"
              name="label"
              type="text"
              maxlength="100"
              [ngModel]="label"
              (input)="onLabelInput($event)"
              required
            />

            <button type="submit" [disabled]="saving()">
              {{ saving() ? 'Saving...' : 'Save comparison area' }}
            </button>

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
            <p>You must be an authenticated user to compare weather records.</p>

            <div class="actions">
              <button
                type="button"
                (click)="showWarning = false"
              >
                Close
              </button>

              <a routerLink="/login">Log in</a>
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

    button, input {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      font: inherit;
    }

    form {
      display: grid;
      gap: 0.75rem;
      max-width: 32rem;
      margin-block: 1.5rem;
    }

    ul {
      display: grid;
      gap: 0.75rem;
      padding: 0;
      list-style: none;
    }

    li {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem;
      border: 1px solid #d7e0ed;
      background: white;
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
      background: white;
    }

    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      margin-top: 1.25rem;
    }
  `,
})
export class Comparison {
  protected readonly auth = inject(ApiAuthService);
  private readonly api = inject(ApiService);

  protected showWarning =
    inject(ActivatedRoute).snapshot.queryParamMap.get('authRequired') === 'true';

  protected areas = signal<ComparisonArea[]>([]);
  protected comparison = signal<CountryComparison[]>([]);
  protected loading = signal(false);
  protected saving = signal(false);
  protected error = signal('');

  protected country = '';
  protected locationName = '';
  protected label = '';
  protected feedback = signal('');

  // State for retrieving an individual comparison area
  protected selectedArea = signal<ComparisonArea | null>(null);
  protected loadingAreaId = signal<string | null>(null);
  protected areaDetailsLoading = signal(false);
  protected areaDetailsError = signal('');

  // State for editing a comparison area
  protected editingAreaId = signal<string | null>(null);
  protected editLabel = signal('');
  protected editLocationName = signal('');
  protected editCountry = signal('');
  protected updatingArea = signal(false);
  protected updateError = signal('');
  protected updateFeedback = signal('');

  // State for deleting a comparison area
  protected deletingAreaId = signal<string | null>(null);
  protected deleteError = signal('');

  constructor() {
    const userId = this.auth.currentSession?.user_id;

    if (!userId) {
      this.error.set('Sign in again before loading comparison areas.');
      return;
    }

    this.loading.set(true);

    this.api.getComparisonAreas(userId).subscribe({
      next: (response) => {
        this.areas.set(response.comparison_areas);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(
          this.errorMessage(error, 'Unable to load comparison areas.')
        );
        this.loading.set(false);
      },
    });
  }

  // Retrieve an individual comparison area
  protected viewComparisonArea(locationId: string): void {
    const userId = this.auth.currentSession?.user_id;

    if (!userId) {
      this.areaDetailsError.set(
        'Sign in again to retrieve a comparison area.'
      );
      return;
    }

    this.loadingAreaId.set(locationId);
    this.areaDetailsLoading.set(true);
    this.areaDetailsError.set('');
    this.selectedArea.set(null);

    this.api.getComparisonArea(userId, locationId).subscribe({
      next: (response) => {
        this.selectedArea.set(response.location);
        this.areaDetailsLoading.set(false);
        this.loadingAreaId.set(null);
      },
      error: (error: unknown) => {
        this.areaDetailsError.set(
          this.errorMessage(error, 'Unable to retrieve this comparison area.')
        );
        this.areaDetailsLoading.set(false);
        this.loadingAreaId.set(null);
      },
    });
  }

  // Close the individual comparison area details
  protected closeAreaDetails(): void {
    this.selectedArea.set(null);
    this.areaDetailsError.set('');
  }

  // Open the edit form and populate it with the selected area's details
  protected editComparisonArea(area: ComparisonArea): void {
    this.editingAreaId.set(area._id);
    this.editLabel.set(area.label ?? '');
    this.editLocationName.set(area.location_name);
    this.editCountry.set(area.country);

    this.updateError.set('');
    this.updateFeedback.set('');
  }

  // Close the edit form
  protected cancelEdit(): void {
    this.editingAreaId.set(null);
    this.editLabel.set('');
    this.editLocationName.set('');
    this.editCountry.set('');
    this.updateError.set('');
  }

  // Update an existing comparison area
  protected saveComparisonArea(): void {
    const userId = this.auth.currentSession?.user_id;
    const locationId = this.editingAreaId();

    if (!userId || !locationId) {
      this.updateError.set('Unable to update comparison area.');
      return;
    }

    const request: UpdateComparisonAreaRequest = {
      label: this.editLabel().trim(),
      location_name: this.editLocationName().trim(),
      country: this.editCountry().trim(),
    };

    if (!request.label || !request.location_name || !request.country) {
      this.updateError.set('Please fill in all fields.');
      return;
    }

    this.updatingArea.set(true);
    this.updateError.set('');
    this.updateFeedback.set('');

    this.api.updateComparisonArea(userId, locationId, request).subscribe({
      next: () => {
        this.areas.update((areas) =>
          areas.map((area) =>
            area._id === locationId
              ? { ...area, ...request }
              : area
          )
        );

        if (this.selectedArea()?._id === locationId) {
          this.selectedArea.update((area) =>
            area ? { ...area, ...request } : null
          );
        }

        this.editingAreaId.set(null);
        this.updateFeedback.set('Comparison area updated successfully.');
        this.updatingArea.set(false);
      },
      error: (error: unknown) => {
        this.updateError.set(
          this.errorMessage(error, 'Failed to update comparison area.')
        );
        this.updatingArea.set(false);
      },
    });
  }

  // Delete an existing comparison area
  protected deleteComparisonArea(locationId: string): void {
    const userId = this.auth.currentSession?.user_id;

    if (!userId) {
      this.deleteError.set(
        'You must be logged in to delete a comparison area.'
      );
      return;
    }

    if (!confirm('Are you sure you want to delete this comparison area?')) {
      return;
    }

    this.deletingAreaId.set(locationId);
    this.deleteError.set('');

    this.api.deleteComparisonArea(userId, locationId).subscribe({
      next: () => {
        this.areas.update((areas) =>
          areas.filter((area) => area._id !== locationId)
        );

        if (this.selectedArea()?._id === locationId) {
          this.selectedArea.set(null);
        }

        if (this.editingAreaId() === locationId) {
          this.cancelEdit();
        }

        this.deletingAreaId.set(null);
      },
      error: (error: unknown) => {
        this.deleteError.set(
          this.errorMessage(error, 'Failed to delete comparison area.')
        );
        this.deletingAreaId.set(null);
      },
    });
  }

  protected canCompare(): boolean {
    return new Set(
      this.areas().map((area) => area.country.trim().toLocaleLowerCase())
    ).size >= 2;
  }

  protected compareCountries(): void {
    if (!this.canCompare()) return;

    this.error.set('');

    this.api.compareCountries().subscribe({
      next: (response) => this.comparison.set(response.countries),
      error: (error: unknown) => {
        this.error.set(
          this.errorMessage(error, 'Unable to compare saved countries.')
        );
      },
    });
  }

  protected onCountryInput(event: Event): void {
    this.country = (event.target as HTMLInputElement).value;
  }

  protected onLocationInput(event: Event): void {
    this.locationName = (event.target as HTMLInputElement).value;
  }

  protected onLabelInput(event: Event): void {
    this.label = (event.target as HTMLInputElement).value;
  }

  // Create a new comparison area
  protected submitComparisonArea(): void {
    const userId = this.auth.currentSession?.user_id;

    if (
      !userId ||
      !this.country.trim() ||
      !this.locationName.trim() ||
      !this.label.trim()
    ) {
      this.feedback.set(
        'Enter a country, location name, and label to continue.'
      );
      return;
    }

    this.saving.set(true);
    this.feedback.set('');

    this.api.createComparisonArea(userId, {
      country: this.country.trim(),
      location_name: this.locationName.trim(),
      label: this.label.trim(),
    }).subscribe({
      next: (response) => {
        this.areas.update((areas) => [...areas, response.location]);
        this.feedback.set('Comparison area saved.');
        this.saving.set(false);

        this.country = '';
        this.locationName = '';
        this.label = '';
      },
      error: (error: unknown) => {
        this.feedback.set(
          this.errorMessage(error, 'Unable to save this comparison area.')
        );
        this.saving.set(false);
      },
    });
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof HttpErrorResponse
      ? error.error?.message ?? fallback
      : fallback;
  }
}
