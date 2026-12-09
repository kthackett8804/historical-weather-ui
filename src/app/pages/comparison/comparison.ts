
import { AsyncPipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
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

/** Angular class that implements comparison behavior. */
@Component({
  selector: 'app-comparison',
  imports: [AsyncPipe, DecimalPipe, FormsModule, RouterLink, TemperatureColor],
  template: `
    <section aria-labelledby="comparison-title">
      <header class="page-heading">
        <p class="eyebrow">MY WEATHER</p>
        <h1 id="comparison-title">Comparison</h1>
        <p>Save places around the world and compare their weather.</p>
      </header>

      @if (auth.isLoading$ | async) {
        <p class="state-message" role="status">Checking your account...</p>
      } @else if (auth.isAuthenticated$ | async) {
        @if (loading()) {
          <p class="state-message" role="status">Loading comparison areas...</p>
        } @else if (error()) {
          <p class="state-message error" role="alert">{{ error() }}</p>
        } @else if (areas().length) {
          <div class="list-heading">
            <h2>Saved places</h2>
            <p>{{ areas().length }} {{ areas().length === 1 ? 'place' : 'places' }}</p>
          </div>
          <ul class="saved-list" aria-label="Saved comparison areas">
            @for (area of areas(); track area._id) {
              <li class="saved-card">
                <div class="area-summary">
                  <div class="area-mark" aria-hidden="true">
                    {{ area.label.slice(0, 1).toUpperCase() }}
                  </div>
                  <div class="area-info">
                    <p class="area-label">{{ area.label }}</p>
                    <h3>{{ area.location_name }}</h3>
                    <p>{{ area.country }}</p>
                  </div>
                  <div class="card-actions">
                    <button
                      type="button"
                      class="secondary-button"
                      (click)="editComparisonArea(area)"
                      [disabled]="updatingArea() || deletingAreaId() === area._id"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      class="danger-button"
                      (click)="deleteComparisonArea(area._id)"
                      [disabled]="deletingAreaId() === area._id || updatingArea()"
                    >
                      {{ deletingAreaId() === area._id ? 'Deleting...' : 'Delete' }}
                    </button>
                  </div>
                </div>
              </li>
            }
          </ul>
        } @else {
          <p class="empty-state" role="status">
            No comparison places yet. Add one below to get started.
          </p>
        }

        @if (deleteError()) {
          <p class="state-message error" role="alert">{{ deleteError() }}</p>
        }

        @if (editingAreaId()) {
          <section class="editor-panel" aria-labelledby="edit-area-title">
            <header class="editor-heading">
              <div>
                <p class="eyebrow">PLACE DETAILS</p>
                <h2 id="edit-area-title">Edit comparison place</h2>
              </div>
              <button
                type="button"
                class="close-button"
                aria-label="Close comparison editor"
                (click)="cancelEdit()"
                [disabled]="updatingArea()"
              >
                &times;
              </button>
            </header>

            <form class="area-form" (ngSubmit)="saveComparisonArea()">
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
                <p class="form-error" role="alert">{{ updateError() }}</p>
              }

              <div class="form-actions">
                <button class="primary-button" type="submit" [disabled]="updatingArea()">
                {{ updatingArea() ? 'Saving...' : 'Save changes' }}
                </button>
                <button
                  type="button"
                  class="secondary-button"
                  (click)="cancelEdit()"
                  [disabled]="updatingArea()"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        }

        @if (updateFeedback()) {
          <p class="action-feedback" role="status">{{ updateFeedback() }}</p>
        }

        <section class="compare-panel" aria-labelledby="compare-action-title">
          <div>
            <h2 id="compare-action-title">Compare countries</h2>
            <p>Choose two saved countries to compare their weather statistics.</p>
          </div>
          <div class="country-selectors">
            <label for="compare-country-a">
              First country
              <select
                id="compare-country-a"
                [ngModel]="selectedCountryA()"
                (ngModelChange)="selectCountryA($event)"
                [ngModelOptions]="{ standalone: true }"
              >
                @for (country of availableCountries(); track country) {
                  <option [value]="country" [disabled]="country === selectedCountryB()">
                    {{ country }}
                  </option>
                }
              </select>
            </label>
            <label for="compare-country-b">
              Second country
              <select
                id="compare-country-b"
                [ngModel]="selectedCountryB()"
                (ngModelChange)="selectCountryB($event)"
                [ngModelOptions]="{ standalone: true }"
              >
                @for (country of availableCountries(); track country) {
                  <option [value]="country" [disabled]="country === selectedCountryA()">
                    {{ country }}
                  </option>
                }
              </select>
            </label>
          </div>
          <button
            type="button"
            class="primary-button"
            data-compare
            (click)="compareCountries()"
            [disabled]="loading() || comparisonLoading() || !canCompare()"
            [attr.aria-describedby]="canCompare() ? null : 'compare-hint'"
          >
            {{ comparisonLoading() ? 'Comparing...' : 'Compare selected countries' }}
          </button>
          @if (!canCompare()) {
            <p id="compare-hint" class="compare-hint">
              Save places in at least two different countries to compare them.
            </p>
          }
        </section>

        @if (comparisonError()) {
          <p class="state-message error" role="alert">{{ comparisonError() }}</p>
        }

        @if (comparisonLoading()) {
          <p class="state-message" role="status">Comparing saved countries...</p>
        }

        @if (comparisonRequested().length) {
          <section class="results-panel" aria-labelledby="comparison-results-title">
            <h2 id="comparison-results-title">Country weather comparison</h2>
            <p class="results-summary">
              Comparing saved countries: {{ comparisonRequested().join(', ') }}
            </p>
            @if (comparison().length) {
              <div
                class="comparison-table-scroll"
                role="region"
                aria-label="Country weather comparison results"
                tabindex="0"
              >
                <table class="comparison-table">
                  <caption class="visually-hidden">
                    Average, minimum, and maximum weather statistics for each requested country
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Country</th>
                      <th scope="col">Average temperature</th>
                      <th scope="col">Minimum temperature</th>
                      <th scope="col">Maximum temperature</th>
                      <th scope="col">Average humidity</th>
                      <th scope="col">Average wind speed</th>
                      <th scope="col">Total precipitation</th>
                      <th scope="col">Average UV index</th>
                      <th scope="col">Weather records</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (country of comparison(); track country.country) {
                      <tr>
                        <th scope="row">{{ country.country }}</th>
                        <td><app-temperature-color [temperature]="country.avg_temperature" /></td>
                        <td>{{ country.min_temperature | number: '1.1-1' }}°C</td>
                        <td>{{ country.max_temperature | number: '1.1-1' }}°C</td>
                        <td>{{ country.avg_humidity | number: '1.1-1' }}%</td>
                        <td>{{ country.avg_wind_speed | number: '1.1-1' }} km/h</td>
                        <td>{{ country.total_precipitation_mm | number: '1.1-1' }} mm</td>
                        <td>{{ country.avg_uv_index | number: '1.1-1' }}</td>
                        <td>{{ country.records }} weather records</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <p class="state-message" role="status">
                No weather records are available for the requested countries.
              </p>
            }
          </section>
        }

        <details class="create-panel">
          <summary>
            <span>Add a comparison place</span>
            <span class="summary-help">Save another location to compare</span>
          </summary>
          <form class="area-form create-form" (ngSubmit)="submitComparisonArea()">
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

            <button class="primary-button" type="submit" [disabled]="saving()">
              {{ saving() ? 'Saving...' : 'Save comparison area' }}
            </button>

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
            <p>You must be an authenticated user to compare weather records.</p>

            <div class="actions">
              <button
                type="button"
                class="secondary-button"
                (click)="showWarning = false"
              >
                Close
              </button>

              <a routerLink="/login" class="primary-button">Log in</a>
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

    .list-heading {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 0.75rem;
    }

    .list-heading h2 {
      font-size: 1.125rem;
    }

    .list-heading p {
      margin: 0;
      color: #536b87;
      font-size: 0.875rem;
    }

    .saved-list {
      display: grid;
      gap: 0.75rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .saved-card,
    .compare-panel,
    .editor-panel,
    .results-panel,
    .create-panel {
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: white;
    }

    .saved-card {
      padding: 1rem;
    }

    .area-summary {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .area-mark {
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

    .area-info {
      min-width: 0;
      flex: 1;
    }

    .area-label {
      margin: 0 0 0.25rem;
      color: #536b87;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .area-info h3 {
      font-size: 1rem;
    }

    .area-info > p:last-child {
      margin: 0.25rem 0 0;
      color: #536b87;
    }

    .card-actions,
    .form-actions,
    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }

    button,
    input,
    select {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      font: inherit;
    }

    input {
      width: 100%;
      border: 1px solid #b8c6d8;
      border-radius: 0.25rem;
      color: #172b46;
      background: white;
    }

    select {
      width: 100%;
      border: 1px solid #b8c6d8;
      border-radius: 0.25rem;
      color: #172b46;
      background: white;
    }

    .primary-button,
    .secondary-button,
    .danger-button {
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

    .primary-button {
      color: white;
      background: #1d67c8;
    }

    .primary-button:hover:not(:disabled) {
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
    select:focus-visible,
    summary:focus-visible {
      outline: 3px solid #1d67c8;
      outline-offset: 2px;
    }

    .editor-panel {
      margin-top: 1.5rem;
      padding: 1.5rem;
    }

    .editor-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .editor-heading h2,
    .compare-panel h2,
    .results-panel h2 {
      font-size: 1.125rem;
    }

    .close-button {
      display: grid;
      width: 2.5rem;
      min-height: 2.5rem;
      place-items: center;
      padding: 0;
      border: 1px solid #b8c6d8;
      border-radius: 0.25rem;
      color: #536b87;
      background: white;
      font-size: 1.5rem;
      line-height: 1;
      cursor: pointer;
    }

    .area-form {
      display: grid;
      gap: 0.5rem;
      max-width: 36rem;
    }

    .area-form label {
      margin-top: 0.25rem;
      color: #172b46;
      font-size: 0.875rem;
      font-weight: 700;
    }

    .form-actions {
      margin-top: 0.5rem;
    }

    .form-error {
      margin: 0.25rem 0;
      color: #a32121;
    }

    .action-feedback {
      margin: 1rem 0 0;
      color: #245c3b;
    }

    .compare-panel {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 0.5rem 1rem;
      margin-top: 1.5rem;
      padding: 1.25rem;
    }

    .compare-panel > div:first-child {
      grid-column: 1 / -1;
    }

    .compare-panel > div > p {
      margin: 0.5rem 0 0;
      color: #536b87;
    }

    .country-selectors {
      display: grid;
      grid-column: 1;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem;
    }

    .country-selectors label {
      display: grid;
      gap: 0.35rem;
      color: #172b46;
      font-size: 0.875rem;
      font-weight: 700;
    }

    .compare-panel > button {
      grid-column: 2;
      justify-self: start;
    }

    .compare-hint {
      grid-column: 1 / -1;
      margin: 0;
      color: #536b87;
      font-size: 0.875rem;
    }

    .results-panel {
      margin-top: 1.5rem;
      padding: 1.25rem;
    }

    .results-summary {
      margin: 0.5rem 0 1rem;
      color: #536b87;
    }

    .comparison-table-scroll {
      overflow-x: auto;
      border: 1px solid #d7e0ed;
      border-radius: 0.375rem;
    }

    .comparison-table {
      width: 100%;
      min-width: 68rem;
      border-collapse: collapse;
      text-align: left;
    }

    .comparison-table th,
    .comparison-table td {
      padding: 0.75rem;
      border-bottom: 1px solid #e3eaf3;
      white-space: nowrap;
    }

    .comparison-table thead {
      color: #536b87;
      background: #f2f6fb;
      font-size: 0.8125rem;
    }

    .comparison-table tbody th {
      color: #172b46;
      text-align: left;
    }

    .comparison-table tbody tr:last-child th,
    .comparison-table tbody tr:last-child td {
      border-bottom: 0;
    }

    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      clip-path: inset(50%);
    }

    .comparison-table-scroll:focus-visible {
      outline: 3px solid #1d67c8;
      outline-offset: 2px;
    }

    .comparison-table td app-temperature-color {
      font-weight: 700;
    }

    .results-panel > h2 {
      font-size: 1.125rem;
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

    .create-form {
      padding: 0 1rem 1rem;
    }

    .form-feedback {
      margin: 0;
      color: #536b87;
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
      justify-content: flex-end;
      margin-top: 1.25rem;
    }

    @media (max-width: 40rem) {
      .area-summary {
        align-items: flex-start;
        flex-wrap: wrap;
      }

      .card-actions {
        width: 100%;
        margin-left: calc(2.75rem + 1rem);
      }

      .card-actions button {
        flex: 1;
      }

      .compare-panel {
        grid-template-columns: 1fr;
      }

      .country-selectors {
        grid-column: auto;
        grid-template-columns: 1fr;
      }

      .compare-panel > button {
        grid-column: auto;
      }

      .editor-panel {
        padding: 1rem;
      }
    }
  `,
})
export class Comparison {
  /** auth used by this component or service; */
  protected readonly auth = inject(ApiAuthService);
  /** api used by this component or service; */
  private readonly api = inject(ApiService);

  /** show Warning used by this component or service; */
  protected showWarning =
    inject(ActivatedRoute).snapshot.queryParamMap.get('authRequired') === 'true';

  /** areas used by this component or service; */
  protected areas = signal<ComparisonArea[]>([]);
  /** comparison used by this component or service; */
  protected comparison = signal<CountryComparison[]>([]);
  /** comparison Requested used by this component or service; */
  protected comparisonRequested = signal<string[]>([]);
  /** available Countries used by this component or service; */
  protected readonly availableCountries = computed(() => {
    /** Defines countries for application use. */
const countries = new Map<string, string>();
    for (const area of this.areas()) {
            /** Defines country for application use. */
const country = area.country.trim();
            /** Defines key for application use. */
const key = country.toLowerCase();
      if (country && !countries.has(key)) countries.set(key, country);
    }
    return [...countries.values()];
  });
  /** selected Country A used by this component or service; */
  protected selectedCountryA = signal('');
  /** selected Country B used by this component or service; */
  protected selectedCountryB = signal('');
  /** comparison Loading used by this component or service; */
  protected comparisonLoading = signal(false);
  /** comparison Error used by this component or service; */
  protected comparisonError = signal('');
  /** loading used by this component or service; */
  protected loading = signal(false);
  /** saving used by this component or service; */
  protected saving = signal(false);
  /** error used by this component or service; */
  protected error = signal('');

  /** country used by this component or service; */
  protected country = '';
  /** location Name used by this component or service; */
  protected locationName = '';
  /** label used by this component or service; */
  protected label = '';
  /** feedback used by this component or service; */
  protected feedback = signal('');

  // State for editing a comparison area
  /** editing Area Id used by this component or service; */
  protected editingAreaId = signal<string | null>(null);
  /** edit Label used by this component or service; */
  protected editLabel = signal('');
  /** edit Location Name used by this component or service; */
  protected editLocationName = signal('');
  /** edit Country used by this component or service; */
  protected editCountry = signal('');
  /** updating Area used by this component or service; */
  protected updatingArea = signal(false);
  /** update Error used by this component or service; */
  protected updateError = signal('');
  /** update Feedback used by this component or service; */
  protected updateFeedback = signal('');

  // State for deleting a comparison area
  /** deleting Area Id used by this component or service; */
  protected deletingAreaId = signal<string | null>(null);
  /** delete Error used by this component or service; */
  protected deleteError = signal('');

  /**
   * Initializes the component or service.
   */
  constructor() {
    /** Defines user Id for application use. */
const userId = this.auth.currentSession?.user_id;

    if (!userId) {
      this.error.set('Sign in again before loading comparison areas.');
      return;
    }

    this.loading.set(true);

    this.api.getComparisonAreas(userId).subscribe({
      next: (response) => {
        this.areas.set(response.comparison_areas);
        this.synchronizeCountrySelection();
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

  // Open the edit form and populate it with the area's current values.
  /**
   * Handles edit comparison area data or state.
   * @param area The area value.
   */
  protected editComparisonArea(area: ComparisonArea): void {
    this.editingAreaId.set(area._id);
    this.editLabel.set(area.label ?? '');
    this.editLocationName.set(area.location_name);
    this.editCountry.set(area.country);

    this.updateError.set('');
    this.updateFeedback.set('');
  }

  // Close the edit form
  /**
   * Handles cancel edit data or state.
   */
  protected cancelEdit(): void {
    this.editingAreaId.set(null);
    this.editLabel.set('');
    this.editLocationName.set('');
    this.editCountry.set('');
    this.updateError.set('');
  }

  // Update an existing comparison area
  /**
   * Updates save comparison area data or state.
   */
  protected saveComparisonArea(): void {
    /** Defines user Id for application use. */
const userId = this.auth.currentSession?.user_id;
    /** Defines location Id for application use. */
const locationId = this.editingAreaId();

    if (!userId || !locationId) {
      this.updateError.set('Unable to update comparison area.');
      return;
    }

    /** Defines request for application use. */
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
        this.synchronizeCountrySelection();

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
  /**
   * Deletes delete comparison area data or state.
   * @param locationId The comparison-area identifier.
   */
  protected deleteComparisonArea(locationId: string): void {
    /** Defines user Id for application use. */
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
        this.synchronizeCountrySelection();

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

  /**
   * Runs can compare data or state.
   * @returns The result of the operation.
   */
  protected canCompare(): boolean {
    return (
      this.availableCountries().length >= 2 &&
      !!this.selectedCountryA() &&
      !!this.selectedCountryB() &&
      this.selectedCountryA() !== this.selectedCountryB()
    );
  }

  /**
   * Updates select country a data or state.
   * @param country The country name.
   */
  protected selectCountryA(country: string): void {
    this.selectedCountryA.set(country);
    this.clearComparison();
  }

  /**
   * Updates select country b data or state.
   * @param country The country name.
   */
  protected selectCountryB(country: string): void {
    this.selectedCountryB.set(country);
    this.clearComparison();
  }

  /**
   * Retrieves compare countries data or state.
   */
  protected compareCountries(): void {
    if (!this.canCompare()) return;

    this.comparisonError.set('');
    this.comparisonLoading.set(true);
    /** Defines selected Countries for application use. */
const selectedCountries = [this.selectedCountryA(), this.selectedCountryB()];

    this.api.compareCountries().subscribe({
      next: (response) => {
        this.comparisonRequested.set(selectedCountries);
        this.comparison.set(
          response.countries.filter((country) =>
            selectedCountries.some(
              (selected) => selected.toLowerCase() === country.country.trim().toLowerCase(),
            ),
          ),
        );
        this.comparisonLoading.set(false);
      },
      error: (error: unknown) => {
        this.comparisonError.set(
          this.errorMessage(error, 'Unable to compare saved countries.')
        );
        this.comparisonLoading.set(false);
      },
    });
  }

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
   * Handles on label input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onLabelInput(event: Event): void {
    this.label = (event.target as HTMLInputElement).value;
  }

  // Create a new comparison area
  /**
   * Creates submit comparison area data or state.
   */
  protected submitComparisonArea(): void {
    /** Defines user Id for application use. */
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
        this.synchronizeCountrySelection();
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

  /**
   * Runs synchronize country selection data or state.
   */
  private synchronizeCountrySelection(): void {
    /** Defines countries for application use. */
const countries = this.availableCountries();
    /** Defines first for application use. */
const first =
      countries.find((country) => country === this.selectedCountryA()) ?? countries[0] ?? '';
    /** Defines second for application use. */
const second =
      countries.find(
        (country) => country !== first && country === this.selectedCountryB(),
      ) ??
      countries.find((country) => country !== first) ??
      '';

    this.selectedCountryA.set(first);
    this.selectedCountryB.set(second);
    this.clearComparison();
  }

  /**
   * Deletes clear comparison data or state.
   */
  private clearComparison(): void {
    this.comparison.set([]);
    this.comparisonRequested.set([]);
    this.comparisonError.set('');
  }
}
