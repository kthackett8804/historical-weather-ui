
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocationSuggestions } from '../../components/location-suggestions/location-suggestions';
import { TemperatureColor } from '../../components/temperature-color/temperature-color';
import type { WeatherRecord, GetWeatherRecordsParams } from '../../models';
import { ApiService } from '../../services/api.service';

/** Angular class that implements weather behavior. */
@Component({
  selector: 'app-weather',
  imports: [RouterLink, LocationSuggestions, TemperatureColor],
  template: `
    <section aria-labelledby="weather-title">
      <header class="page-heading">
        <div>
          <p class="eyebrow">WEATHER ATLAS</p>
          <h1 id="weather-title">Weather Explorer</h1>
          <p>Browse historical observations and narrow them to what matters.</p>
        </div>
        <nav class="page-links" aria-label="More weather tools">
          <a routerLink="/weather/search">Advanced search</a>
          <a routerLink="/weather/nearby">Nearby weather</a>
        </nav>
      </header>

      <p class="record-status" role="status" aria-live="polite">
        @if (loading()) {
          Loading weather records...
        } @else if (error()) {
          {{ error() }}
        } @else {
          {{ totalCount() }} weather record{{ totalCount() === 1 ? '' : 's' }} found.
        }
      </p>

      <form class="filter-panel" aria-label="Weather filters" (submit)="applyFilters($event)">
        <div class="filter-panel-heading">
          <div>
            <h2>Find weather records</h2>
            <p>Start with a location or country. Add optional filters if needed.</p>
          </div>
        </div>

        <app-location-suggestions #locationSuggestions />
        <div class="filter-grid">
          <label for="location">
            Location
            <input
              id="location"
              type="search"
              maxlength="100"
              list="weather-city-options"
              [value]="locationQuery"
              (input)="onLocationInput($event)"
              (focus)="locationSuggestions.load()"
              placeholder="e.g. London"
            />
          </label>

          <label for="country">
            Country
            <input
              id="country"
              type="text"
              maxlength="100"
              list="weather-country-options"
              [value]="selectedCountry"
              (input)="onCountryInput($event)"
              (focus)="locationSuggestions.load()"
              placeholder="e.g. United Kingdom"
            />
          </label>
        </div>

        <details class="advanced-filters">
          <summary>
            <span>More filters</span>
            <span>Dates, temperatures, and sorting</span>
          </summary>
          <div class="advanced-filter-grid">
            <fieldset>
              <legend>Date range</legend>
              <label for="date-from">
                From
                <input
                  id="date-from"
                  type="date"
                  [max]="dateTo || null"
                  [value]="dateFrom"
                  (input)="onDateFromInput($event)"
                />
              </label>
              <label for="date-to">
                To
                <input
                  id="date-to"
                  type="date"
                  [min]="dateFrom || null"
                  [value]="dateTo"
                  (input)="onDateToInput($event)"
                />
              </label>
            </fieldset>

            <fieldset>
              <legend>Temperature range</legend>
              <label for="min-celsius">
                Minimum (°C)
                <input
                  id="min-celsius"
                  type="number"
                  step="any"
                  [value]="minTempCelsius"
                  (input)="onMinCelsiusInput($event)"
                  placeholder="e.g. 20"
                />
              </label>
              <label for="max-celsius">
                Maximum (°C)
                <input
                  id="max-celsius"
                  type="number"
                  step="any"
                  [value]="maxTempCelsius"
                  (input)="onMaxCelsiusInput($event)"
                  placeholder="e.g. 30"
                />
              </label>
              <label for="min-fahrenheit">
                Minimum (°F)
                <input
                  id="min-fahrenheit"
                  type="number"
                  step="any"
                  [value]="minTempFahrenheit"
                  (input)="onMinFahrenheitInput($event)"
                  placeholder="e.g. 68"
                />
              </label>
              <label for="max-fahrenheit">
                Maximum (°F)
                <input
                  id="max-fahrenheit"
                  type="number"
                  step="any"
                  [value]="maxTempFahrenheit"
                  (input)="onMaxFahrenheitInput($event)"
                  placeholder="e.g. 86"
                />
              </label>
            </fieldset>

            <fieldset>
              <legend>Sort</legend>
              <label for="sort-by">
                Records by
                <select
                  id="sort-by"
                  [value]="selectedSortBy"
                  (change)="onSortByChange($event)"
                >
                  <option value="date">Date</option>
                </select>
              </label>
              <label for="sort-order">
                Order
                <select
                  id="sort-order"
                  [value]="selectedSort"
                  (change)="onSortChange($event)"
                >
                  <option value="desc">Newest first</option>
                  <option value="asc">Oldest first</option>
                </select>
              </label>
            </fieldset>
          </div>
        </details>

        <div class="form-actions">
          <button class="primary-button" type="submit" [disabled]="loading()">
            {{ loading() ? 'Loading...' : 'Apply filters' }}
          </button>
          <button class="secondary-button" type="button" (click)="clearFilters()">
            Clear filters
          </button>
        </div>
      </form>

      <section aria-labelledby="results-title" class="results">
        <div class="results-heading">
          <h2 id="results-title">Weather records</h2>
          <span>{{ totalCount() }} records</span>
        </div>

        @if (weatherRecords().length) {
          <ul class="result-grid">
            @for (record of weatherRecords(); track record._id) {
              <li class="result-card">
                <a [routerLink]="['/weather', record._id]">
                  <div class="record-location">
                    <h3>{{ record.location_name }}</h3>
                    <span>{{ record.country }}</span>
                  </div>
                  <p class="record-condition">{{ record.condition_text }}</p>
                  <p class="record-meta">{{ record.last_updated }}</p>
                  <div class="record-reading">
                    <app-temperature-color [temperature]="record.temperature_celsius" />
                    <span>{{ record.precip_mm }} mm precipitation</span>
                  </div>
                  <span class="record-link-label">View details <span aria-hidden="true">→</span></span>
                </a>
              </li>
            }
          </ul>
        } @else if (!loading() && !error()) {
          <p class="empty-state">No weather records match these filters.</p>
        }

        <nav class="pagination" aria-label="Weather records pagination">
          <div class="page-navigation">
            <button
              class="secondary-button"
              type="button"
              (click)="previousPage()"
              [disabled]="currentPage() <= 1 || loading()"
            >
              Previous
            </button>
            <span>Page {{ currentPage() }} of {{ totalPages() }}</span>
            <button
              class="secondary-button"
              type="button"
              (click)="nextPage()"
              [disabled]="currentPage() >= totalPages() || loading()"
            >
              Next
            </button>
          </div>

          <div class="pagination-settings">
            <label for="custom-per-page">Records per page</label>
            <input
              id="custom-per-page"
              type="number"
              min="1"
              max="1000"
              [value]="perPage()"
              (change)="onCustomPerPageChange($event)"
            />
            <label for="go-to-page">Go to page</label>
            <input
              id="go-to-page"
              type="number"
              min="1"
              [max]="totalPages()"
              [value]="currentPage()"
              (change)="onGoToPageChange($event)"
            />
          </div>
        </nav>
      </section>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    section {
      width: min(100% - 2rem, 72rem);
      margin-inline: auto;
      padding-block: 1.5rem 3rem;
    }

    .page-heading {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 1.5rem;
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

    .page-heading > div > p:last-child {
      margin: 0.5rem 0 0;
      color: #536b87;
    }

    .page-links {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .page-links a {
      display: inline-flex;
      min-height: 2.75rem;
      align-items: center;
      padding: 0.6rem 0.9rem;
      border: 1px solid #b8c6d8;
      border-radius: 0.25rem;
      color: #1d4f87;
      background: white;
      font-weight: 700;
      text-decoration: none;
    }

    .page-links a:hover {
      background: #f2f6fb;
    }

    .record-status {
      margin: 0 0 1rem;
      color: #536b87;
      font-size: 0.875rem;
    }

    .filter-panel {
      display: grid;
      gap: 1rem;
      padding: 1.25rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: white;
    }

    input,
    select,
    button {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      font: inherit;
    }

    input,
    select {
      width: 100%;
      border: 1px solid #b8c6d8;
      border-radius: 0.25rem;
      color: #172b46;
      background: white;
    }

    .filter-panel-heading p {
      margin: 0.4rem 0 0;
      color: #536b87;
    }

    .filter-panel-heading h2 {
      font-size: 1.125rem;
    }

    .filter-grid,
    .advanced-filter-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
    }

    .filter-grid > label,
    fieldset label {
      display: grid;
      gap: 0.4rem;
      color: #172b46;
      font-size: 0.875rem;
      font-weight: 700;
    }

    .advanced-filters {
      border-top: 1px solid #e3eaf3;
    }

    .advanced-filters summary {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.25rem 1rem;
      padding-block: 1rem 0;
      color: #1d4f87;
      font-weight: 700;
      cursor: pointer;
    }

    .advanced-filters summary span:last-child {
      color: #536b87;
      font-size: 0.875rem;
      font-weight: 400;
    }

    .advanced-filter-grid {
      margin-top: 1rem;
    }

    fieldset {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-content: start;
      gap: 0.75rem;
      padding: 0.75rem;
      border: 1px solid #e3eaf3;
      border-radius: 0.375rem;
    }

    fieldset legend {
      padding-inline: 0.25rem;
      color: #536b87;
      font-size: 0.8125rem;
      font-weight: 700;
    }

    fieldset label {
      min-width: 0;
    }

    fieldset:last-child label {
      grid-column: 1 / -1;
    }

    .form-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .primary-button,
    .secondary-button {
      display: inline-flex;
      min-height: 2.75rem;
      align-items: center;
      justify-content: center;
      padding: 0.6rem 0.9rem;
      border: 1px solid transparent;
      border-radius: 0.25rem;
      font-weight: 700;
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

    button:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }

    button:focus-visible,
    input:focus-visible,
    select:focus-visible,
    summary:focus-visible,
    .page-links a:focus-visible,
    .result-card a:focus-visible {
      outline: 3px solid #1d67c8;
      outline-offset: 2px;
    }

    .results {
      margin-block: 1.5rem;
    }

    .results-heading {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 1rem;
    }

    .results-heading span {
      color: #536b87;
      font-size: 0.875rem;
    }

    .result-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
      gap: 1rem;
      margin: 0.75rem 0 0;
      padding: 0;
      list-style: none;
    }

    .result-card {
      overflow: hidden;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: white;
    }

    .result-card a {
      display: block;
      height: 100%;
      padding: 1.25rem;
      color: inherit;
      text-decoration: none;
    }

    .result-card a:hover {
      background: #f8fafd;
    }

    .record-location {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0.25rem 0.5rem;
    }

    .record-location h3 {
      font-size: 1.125rem;
    }

    .record-location span,
    .record-meta {
      color: #536b87;
      font-size: 0.875rem;
    }

    .record-condition {
      margin: 1rem 0 0;
      color: #172b46;
    }

    .record-meta {
      margin: 0.25rem 0 0;
    }

    .record-reading {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0.5rem;
      margin-top: 0.75rem;
    }

    .record-reading > span {
      color: #536b87;
      font-size: 0.875rem;
    }

    .record-link-label {
      display: inline-block;
      margin-top: 1rem;
      color: #1d67c8;
      font-size: 0.875rem;
      font-weight: 700;
    }

    .empty-state {
      margin: 0.75rem 0 0;
      padding: 1rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      color: #536b87;
      background: white;
    }

    .pagination {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-top: 1rem;
      padding: 1rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: white;
    }

    .page-navigation,
    .pagination-settings {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
    }

    .page-navigation span {
      color: #536b87;
      font-size: 0.875rem;
    }

    .pagination-settings label {
      color: #536b87;
      font-size: 0.8125rem;
      font-weight: 700;
    }

    .pagination-settings input {
      width: 5rem;
    }

    @media (max-width: 48rem) {
      .page-heading {
        align-items: flex-start;
        flex-direction: column;
      }

      .advanced-filter-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 36rem) {
      .filter-grid,
      fieldset {
        grid-template-columns: 1fr;
      }

      .form-actions,
      .page-navigation,
      .pagination-settings {
        align-items: stretch;
        flex-direction: column;
      }

      .form-actions button,
      .page-navigation button {
        width: 100%;
      }

      .pagination-settings input {
        width: 100%;
      }
    }
  `,
})
export class Weather implements OnInit {
  /** api used by this component or service; */
  private readonly api = inject(ApiService);
  /** page Storage Key used by this component or service; */
  private readonly pageStorageKey = 'weather-page';
  /** filters Storage Key used by this component or service; */
  private readonly filtersStorageKey = 'weather-filters';

  /** weather Records used by this component or service; */
  protected weatherRecords = signal<WeatherRecord[]>([]);
  /** total Count used by this component or service; */
  protected totalCount = signal(0);
  /** loading used by this component or service; */
  protected loading = signal(false);
  /** error used by this component or service; */
  protected error = signal('');

  /** current Page used by this component or service; */
  protected currentPage = signal(1);
  /** per Page used by this component or service; */
  protected perPage = signal(20);

  /** location Query used by this component or service; */
  protected locationQuery = '';
  /** selected Country used by this component or service; */
  protected selectedCountry = '';

  /** date From used by this component or service; */
  protected dateFrom = '';
  /** date To used by this component or service; */
  protected dateTo = '';

  /** min Temp Celsius used by this component or service; */
  protected minTempCelsius = '';
  /** max Temp Celsius used by this component or service; */
  protected maxTempCelsius = '';

  /** min Temp Fahrenheit used by this component or service; */
  protected minTempFahrenheit = '';
  /** max Temp Fahrenheit used by this component or service; */
  protected maxTempFahrenheit = '';

  /** selected Sort By used by this component or service; */
  protected selectedSortBy = 'date';
  /** selected Sort used by this component or service; */
  protected selectedSort: 'newest' | 'oldest' = 'newest';

  /** total Pages used by this component or service; */
  protected totalPages = () =>
    Math.max(1, Math.ceil(this.totalCount() / this.perPage()));

  /**
   * Runs ng on init data or state.
   */
  ngOnInit(): void {
    this.restoreState();
    this.loadRecords();
  }

  /**
   * Runs restore state data or state.
   */
  private restoreState(): void {
    /** Defines stored Page for application use. */
const storedPage = Number(sessionStorage.getItem(this.pageStorageKey));
    if (Number.isSafeInteger(storedPage) && storedPage > 0) {
      this.currentPage.set(storedPage);
    }

    /** Defines stored Filters for application use. */
const storedFilters = sessionStorage.getItem(this.filtersStorageKey);
    if (!storedFilters) return;

        /** Defines parsed for application use. */
let parsed: unknown;
    try {
      parsed = JSON.parse(storedFilters);
    } catch (error) {
      if (error instanceof SyntaxError) return;
      throw error;
    }

    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return;

    /** Defines filters for application use. */
const filters = parsed as Record<string, unknown>;
    this.locationQuery =
      typeof filters['locationQuery'] === 'string' ? filters['locationQuery'].slice(0, 100) : '';
    this.selectedCountry =
      typeof filters['selectedCountry'] === 'string'
        ? filters['selectedCountry'].slice(0, 100)
        : '';
    this.dateFrom = typeof filters['dateFrom'] === 'string' ? filters['dateFrom'] : '';
    this.dateTo = typeof filters['dateTo'] === 'string' ? filters['dateTo'] : '';
    this.minTempCelsius =
      typeof filters['minTempCelsius'] === 'string' ? filters['minTempCelsius'] : '';
    this.maxTempCelsius =
      typeof filters['maxTempCelsius'] === 'string' ? filters['maxTempCelsius'] : '';
    this.minTempFahrenheit =
      typeof filters['minTempFahrenheit'] === 'string' ? filters['minTempFahrenheit'] : '';
    this.maxTempFahrenheit =
      typeof filters['maxTempFahrenheit'] === 'string' ? filters['maxTempFahrenheit'] : '';
    this.selectedSortBy = 'date';
    this.selectedSort = filters['selectedSort'] === 'oldest' ? 'oldest' : 'newest';

    /** Defines per Page for application use. */
const perPage = filters['perPage'];
    if (
      typeof perPage === 'number' &&
      Number.isInteger(perPage) &&
      perPage >= 1 &&
      perPage <= 1000
    ) {
      this.perPage.set(perPage);
    }
  }

  /**
   * Retrieves load records data or state.
   */
  private loadRecords(): void {
    this.loading.set(true);
    this.error.set('');

    /** Defines params for application use. */
const params: GetWeatherRecordsParams = {
      page: this.currentPage(),
      per_page: this.perPage(),
      location_name: this.locationQuery.trim() || undefined,
      country: this.selectedCountry.trim() || undefined,
      date_from: this.dateFrom || undefined,
      date_to: this.dateTo || undefined,
      min_temp_celsius: this.toNumber(this.minTempCelsius),
      max_temp_celsius: this.toNumber(this.maxTempCelsius),
      min_temp_fahrenheit: this.toNumber(this.minTempFahrenheit),
      max_temp_fahrenheit: this.toNumber(this.maxTempFahrenheit),
      sort_by: this.selectedSortBy,
      order: this.selectedSort === 'newest' ? 'desc' : 'asc',
    };

    this.api.getWeatherRecords(params).subscribe({
      next: (response) => {
        this.weatherRecords.set(response.data);
        this.totalCount.set(response.total_count);
        this.loading.set(false);

              /** Defines last Page for application use. */
  const lastPage = this.totalPages();
        if (this.currentPage() > lastPage) {
          this.currentPage.set(lastPage);
          this.saveState();
          if (response.total_count > 0) this.loadRecords();
        }
      },
      error: (error: unknown) => {
        this.error.set(
          error instanceof HttpErrorResponse
            ? error.error?.message ?? 'Unable to load weather records.'
            : 'Unable to load weather records.'
        );
        this.loading.set(false);
      },
    });
  }

  /**
   * Runs to number data or state.
   * @param value The value value.
   * @returns The result of the operation.
   */
  private toNumber(value: string): number | undefined {
    if (value.trim() === '') {
      return undefined;
    }

    /** Defines number for application use. */
const number = Number(value);
    return Number.isFinite(number) ? number : undefined;
  }

  /**
   * Handles on location input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onLocationInput(event: Event): void {
    this.locationQuery = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on country input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onCountryInput(event: Event): void {
    this.selectedCountry = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on date from input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onDateFromInput(event: Event): void {
    this.dateFrom = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on date to input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onDateToInput(event: Event): void {
    this.dateTo = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on min celsius input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onMinCelsiusInput(event: Event): void {
    this.minTempCelsius = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on max celsius input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onMaxCelsiusInput(event: Event): void {
    this.maxTempCelsius = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on min fahrenheit input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onMinFahrenheitInput(event: Event): void {
    this.minTempFahrenheit = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on max fahrenheit input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onMaxFahrenheitInput(event: Event): void {
    this.maxTempFahrenheit = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on sort by change data or state.
   * @param event The UI event containing the updated value.
   */
  protected onSortByChange(event: Event): void {
    this.selectedSortBy = (event.target as HTMLSelectElement).value;
  }

  /**
   * Handles on sort change data or state.
   * @param event The UI event containing the updated value.
   */
  protected onSortChange(event: Event): void {
    this.selectedSort =
      (event.target as HTMLSelectElement).value === 'asc'
        ? 'oldest'
        : 'newest';
  }

  /**
   * Handles on per page change data or state.
   * @param event The UI event containing the updated value.
   */
  protected onPerPageChange(event: Event): void {
    this.perPage.set(Number((event.target as HTMLSelectElement).value));
    this.currentPage.set(1);
    this.saveState();
    this.loadRecords();
  }

  /**
   * Handles on custom per page change data or state.
   * @param event The UI event containing the updated value.
   */
  protected onCustomPerPageChange(event: Event): void {
    /** Defines value for application use. */
const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isInteger(value) || value < 1) return;

    this.perPage.set(Math.min(value, 1000));
    this.currentPage.set(1);
    this.saveState();
    this.loadRecords();
  }

  /**
   * Handles on go to page change data or state.
   * @param event The UI event containing the updated value.
   */
  protected onGoToPageChange(event: Event): void {
    /** Defines value for application use. */
const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isInteger(value) || value < 1) return;

    this.currentPage.set(Math.min(value, this.totalPages()));
    this.saveState();
    this.loadRecords();
  }

  /**
   * Runs apply filters data or state.
   * @param event The UI event containing the updated value.
   */
  protected applyFilters(event: Event): void {
    event.preventDefault();

    if (this.dateFrom && this.dateTo && this.dateFrom > this.dateTo) {
      this.error.set('Date from cannot be later than date to.');
      return;
    }

    /** Defines min Celsius for application use. */
const minCelsius = this.toNumber(this.minTempCelsius);
    /** Defines max Celsius for application use. */
const maxCelsius = this.toNumber(this.maxTempCelsius);
    if (
      (this.minTempCelsius && minCelsius === undefined) ||
      (this.maxTempCelsius && maxCelsius === undefined)
    ) {
      this.error.set('Enter valid Celsius temperature values.');
      return;
    }
    if (minCelsius !== undefined && maxCelsius !== undefined && minCelsius > maxCelsius) {
      this.error.set('Minimum Celsius temperature cannot exceed maximum Celsius temperature.');
      return;
    }

    /** Defines min Fahrenheit for application use. */
const minFahrenheit = this.toNumber(this.minTempFahrenheit);
    /** Defines max Fahrenheit for application use. */
const maxFahrenheit = this.toNumber(this.maxTempFahrenheit);
    if (
      (this.minTempFahrenheit && minFahrenheit === undefined) ||
      (this.maxTempFahrenheit && maxFahrenheit === undefined)
    ) {
      this.error.set('Enter valid Fahrenheit temperature values.');
      return;
    }
    if (
      minFahrenheit !== undefined &&
      maxFahrenheit !== undefined &&
      minFahrenheit > maxFahrenheit
    ) {
      this.error.set(
        'Minimum Fahrenheit temperature cannot exceed maximum Fahrenheit temperature.',
      );
      return;
    }

    this.currentPage.set(1);
    this.saveState();
    this.loadRecords();
  }

  /**
   * Handles previous page data or state.
   */
  protected previousPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update((page) => page - 1);
      this.saveState();
      this.loadRecords();
    }
  }

  /**
   * Handles next page data or state.
   */
  protected nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update((page) => page + 1);
      this.saveState();
      this.loadRecords();
    }
  }

  /**
   * Deletes clear filters data or state.
   */
  protected clearFilters(): void {
    this.locationQuery = '';
    this.selectedCountry = '';
    this.dateFrom = '';
    this.dateTo = '';
    this.minTempCelsius = '';
    this.maxTempCelsius = '';
    this.minTempFahrenheit = '';
    this.maxTempFahrenheit = '';
    this.selectedSortBy = 'date';
    this.selectedSort = 'newest';
    this.currentPage.set(1);

    this.saveState();
    this.loadRecords();
  }

  /**
   * Updates save state data or state.
   */
  private saveState(): void {
    sessionStorage.setItem(this.pageStorageKey, String(this.currentPage()));
    sessionStorage.setItem(
      this.filtersStorageKey,
      JSON.stringify({
        locationQuery: this.locationQuery,
        selectedCountry: this.selectedCountry,
        dateFrom: this.dateFrom,
        dateTo: this.dateTo,
        minTempCelsius: this.minTempCelsius,
        maxTempCelsius: this.maxTempCelsius,
        minTempFahrenheit: this.minTempFahrenheit,
        maxTempFahrenheit: this.maxTempFahrenheit,
        selectedSortBy: this.selectedSortBy,
        selectedSort: this.selectedSort,
        perPage: this.perPage(),
      }),
    );
  }
}
