
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocationSuggestions } from '../../components/location-suggestions/location-suggestions';
import { TemperatureColor } from '../../components/temperature-color/temperature-color';
import type {
  WeatherRecord,
  SearchWeatherParams,
} from '../../models';
import { ApiService } from '../../services/api.service';

/** Angular class that implements weather Search behavior. */
@Component({
  selector: 'app-weather-search',
  imports: [RouterLink, LocationSuggestions, TemperatureColor],
  template: `
    <section aria-labelledby="search-title">
      <header class="page-heading">
        <div>
          <p class="eyebrow">WEATHER ATLAS</p>
          <h1 id="search-title">Weather Search</h1>
          <p>Find records by country, conditions, and time.</p>
        </div>
        <a class="back-link" routerLink="/weather">Back to Weather Explorer</a>
      </header>

      <p class="search-status" role="status" aria-live="polite">
        @if (loading()) {
          Searching weather records...
        } @else if (error()) {
          {{ error() }}
        } @else {
          {{ totalCount() }} weather record{{ totalCount() === 1 ? '' : 's' }} found.
        }
      </p>

      <form class="search-panel" aria-label="Search weather records" (submit)="searchRecords($event)">
        <div class="panel-heading">
          <h2>Search filters</h2>
          <p>Choose one or more options to narrow your results.</p>
        </div>

        <app-location-suggestions #locationSuggestions />

        <div class="search-fields">
          <label for="countries">
            Countries
            <input
              id="countries"
              type="text"
              maxlength="100"
              list="weather-country-options"
              placeholder="e.g. Albania, Thailand, Iceland"
              [value]="countries"
              (input)="onCountriesInput($event)"
              (focus)="locationSuggestions.load()"
            />
          </label>

          <label for="condition">
            Weather condition
            <input
              id="condition"
              type="text"
              maxlength="100"
              placeholder="e.g. Partly cloudy"
              [value]="condition"
              (input)="onConditionInput($event)"
            />
          </label>
        </div>

        <details class="result-options">
          <summary>Result options</summary>
          <div class="search-fields options-fields">
            <label for="sort-by">
              Sort by
              <select id="sort-by" [value]="sortBy" (change)="onSortByChange($event)">
                <option value="date">Date</option>
              </select>
            </label>

            <label for="order">
              Sort order
              <select id="order" [value]="sortOrder" (change)="onSortOrderChange($event)">
                <option value="desc">Newest first</option>
                <option value="asc">Oldest first</option>
              </select>
            </label>

            <label for="search-custom-per-page">
              Records per page
              <input
                id="search-custom-per-page"
                type="number"
                min="1"
                max="1000"
                [value]="perPage()"
                (change)="changePerPage($event)"
              />
            </label>
          </div>
        </details>

        <div class="form-actions">
          <button class="primary-button" type="submit" [disabled]="loading()">
            {{ loading() ? 'Searching...' : 'Search records' }}
          </button>
          <button
            class="secondary-button"
            type="button"
            (click)="clearSearch()"
            [disabled]="loading()"
          >
            Clear filters
          </button>
        </div>
      </form>

      @if (records().length) {
        <div class="results-heading">
          <h2>Search results</h2>
          <span>{{ totalCount() }} records</span>
        </div>
        <ul class="result-list">
          @for (record of records(); track record._id) {
            <li class="result-card">
              <a [routerLink]="['/weather', record._id]">
                <div class="record-location">
                  <h3>{{ record.location_name }}</h3>
                  <span>{{ record.country }}</span>
                </div>
                <p class="record-condition">{{ record.condition_text }}</p>
                <div class="record-meta">
                  <span>{{ record.last_updated }}</span>
                  <app-temperature-color [temperature]="record.temperature_celsius" />
                </div>
                <span class="record-link-label">View details <span aria-hidden="true">→</span></span>
              </a>
            </li>
          }
        </ul>
      } @else if (!loading() && !error()) {
        <p class="empty-state">No weather records found.</p>
      }

      @if (totalCount() > 0) {
        <nav class="pagination" aria-label="Weather search pagination">
          <div class="page-navigation">
          <button
            class="secondary-button"
            type="button"
            (click)="previousPage()"
            [disabled]="currentPage() === 1 || loading()"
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
          <label class="page-jump" for="search-go-to-page">
            Go to page
            <input
              id="search-go-to-page"
              type="number"
              min="1"
              [max]="totalPages()"
              [value]="currentPage()"
              (change)="goToPage($event)"
            />
          </label>
        </nav>
      }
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
      margin-bottom: 1rem;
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

    .back-link {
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

    .back-link:hover {
      background: #f2f6fb;
    }

    .search-status {
      margin: 0 0 1rem;
      color: #536b87;
      font-size: 0.875rem;
    }

    .search-panel {
      display: grid;
      gap: 1rem;
      padding: 1.25rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: white;
    }

    .panel-heading h2 {
      font-size: 1.125rem;
    }

    .panel-heading p {
      margin: 0.4rem 0 0;
      color: #536b87;
    }

    .search-fields {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
    }

    .search-fields label,
    .page-jump {
      display: grid;
      gap: 0.4rem;
      color: #172b46;
      font-size: 0.875rem;
      font-weight: 700;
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

    .result-options {
      border-top: 1px solid #e3eaf3;
    }

    .result-options summary {
      padding-top: 1rem;
      color: #1d4f87;
      font-weight: 700;
      cursor: pointer;
    }

    .options-fields {
      margin-top: 1rem;
    }

    .form-actions,
    .page-navigation {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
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
    a:focus-visible {
      outline: 3px solid #1d67c8;
      outline-offset: 2px;
    }

    .results-heading {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 1rem;
      margin-top: 1.5rem;
    }

    .results-heading span {
      color: #536b87;
      font-size: 0.875rem;
    }

    .result-list {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
      gap: 0.75rem;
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
      padding: 1rem;
      color: inherit;
      text-decoration: none;
    }

    .result-card a:hover {
      background: #f5f8fc;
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
      margin: 0.75rem 0;
      color: #172b46;
    }

    .record-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.5rem;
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
      align-items: flex-end;
      justify-content: space-between;
      gap: 1rem;
      margin-top: 1rem;
      padding: 1rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: white;
    }

    .page-navigation span {
      color: #536b87;
      font-size: 0.875rem;
    }

    .page-jump input {
      width: 6rem;
    }

    @media (max-width: 48rem) {
      .page-heading {
        align-items: flex-start;
        flex-direction: column;
      }
    }

    @media (max-width: 36rem) {
      .search-fields {
        grid-template-columns: 1fr;
      }

      .form-actions,
      .page-navigation {
        align-items: stretch;
        flex-direction: column;
      }

      .form-actions button,
      .page-navigation button {
        width: 100%;
      }

      .page-jump,
      .page-jump input {
        width: 100%;
      }
    }
  `,
})
export class WeatherSearch implements OnInit {
  /** api used by this component or service; */
  private readonly api = inject(ApiService);
  /** page Storage Key used by this component or service; */
  private readonly pageStorageKey = 'weather-search-page';
  /** filters Storage Key used by this component or service; */
  private readonly filtersStorageKey = 'weather-search-filters';

  /** countries used by this component or service; */
  protected countries = '';
  /** condition used by this component or service; */
  protected condition = '';

  /** sort By used by this component or service; */
  protected sortBy: SearchWeatherParams['sort_by'] = 'date';
  /** sort Order used by this component or service; */
  protected sortOrder: SearchWeatherParams['order'] = 'desc';

  /** records used by this component or service; */
  protected records = signal<WeatherRecord[]>([]);
  /** total Count used by this component or service; */
  protected totalCount = signal(0);
  /** loading used by this component or service; */
  protected loading = signal(false);
  /** error used by this component or service; */
  protected error = signal('');

  /** current Page used by this component or service; */
  protected currentPage = signal(1);
  /** per Page used by this component or service; */
  protected perPage = signal(10);

  /** total Pages used by this component or service; */
  protected totalPages = () =>
    Math.max(1, Math.ceil(this.totalCount() / this.perPage()));

  /**
   * Runs ng on init data or state.
   */
  ngOnInit(): void {
    /** Defines stored Page for application use. */
const storedPage = Number(sessionStorage.getItem(this.pageStorageKey));
    if (Number.isSafeInteger(storedPage) && storedPage > 0) {
      this.currentPage.set(storedPage);
    }

    if (this.restoreFilters()) {
      this.loadRecords();
    }
  }

  /**
   * Handles on countries input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onCountriesInput(event: Event): void {
    this.countries = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on condition input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onConditionInput(event: Event): void {
    this.condition = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on sort by change data or state.
   * @param event The UI event containing the updated value.
   */
  protected onSortByChange(event: Event): void {
    this.sortBy = (event.target as HTMLSelectElement).value as
      SearchWeatherParams['sort_by'];

    this.currentPage.set(1);
    this.saveState();
  }

  /**
   * Handles on sort order change data or state.
   * @param event The UI event containing the updated value.
   */
  protected onSortOrderChange(event: Event): void {
    this.sortOrder = (event.target as HTMLSelectElement).value as
      SearchWeatherParams['order'];

    this.currentPage.set(1);
    this.saveState();
  }

  /**
   * Updates change per page data or state.
   * @param event The UI event containing the updated value.
   */
  protected changePerPage(event: Event): void {
    /** Defines value for application use. */
const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isInteger(value) || value < 1) return;

    this.perPage.set(Math.min(value, 1000));
    this.currentPage.set(1);
    this.saveState();
    this.loadRecords();
  }

  /**
   * Runs go to page data or state.
   * @param event The UI event containing the updated value.
   */
  protected goToPage(event: Event): void {
    /** Defines value for application use. */
const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isInteger(value) || value < 1) return;

    this.currentPage.set(Math.min(value, this.totalPages()));
    this.saveState();
    this.loadRecords();
  }

  /**
   * Retrieves search records data or state.
   * @param event The UI event containing the updated value.
   */
  protected searchRecords(event: Event): void {
    event.preventDefault();

    this.currentPage.set(1);
    this.saveState();
    this.loadRecords();
  }

  /**
   * Handles previous page data or state.
   */
  protected previousPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update(page => page - 1);
      this.saveState();
      this.loadRecords();
    }
  }

  /**
   * Handles next page data or state.
   */
  protected nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(page => page + 1);
      this.saveState();
      this.loadRecords();
    }
  }

  /**
   * Deletes clear search data or state.
   */
  protected clearSearch(): void {
    this.countries = '';
    this.condition = '';
    this.sortBy = 'date';
    this.sortOrder = 'desc';
    this.currentPage.set(1);
    this.perPage.set(10);

    this.saveState();
    this.loadRecords();
  }

  /**
   * Runs restore filters data or state.
   * @returns The result of the operation.
   */
  private restoreFilters(): boolean {
    /** Defines stored Filters for application use. */
const storedFilters = sessionStorage.getItem(this.filtersStorageKey);
    if (!storedFilters) return false;

        /** Defines parsed for application use. */
let parsed: unknown;
    try {
      parsed = JSON.parse(storedFilters);
    } catch (error) {
      if (error instanceof SyntaxError) return false;
      throw error;
    }

    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return false;
    }

    /** Defines filters for application use. */
const filters = parsed as Record<string, unknown>;
    this.countries =
      typeof filters['countries'] === 'string' ? filters['countries'].slice(0, 100) : '';
    this.condition =
      typeof filters['condition'] === 'string' ? filters['condition'].slice(0, 100) : '';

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

    if (filters['sortBy'] === 'date') this.sortBy = 'date';
    if (filters['sortOrder'] === 'asc' || filters['sortOrder'] === 'desc') {
      this.sortOrder = filters['sortOrder'];
    }

    return true;
  }

  /**
   * Updates save state data or state.
   */
  private saveState(): void {
    sessionStorage.setItem(this.pageStorageKey, String(this.currentPage()));
    sessionStorage.setItem(
      this.filtersStorageKey,
      JSON.stringify({
        countries: this.countries,
        condition: this.condition,
        perPage: this.perPage(),
        sortBy: this.sortBy,
        sortOrder: this.sortOrder,
      }),
    );
  }

  /**
   * Retrieves load records data or state.
   */
  private loadRecords(): void {
    this.loading.set(true);
    this.error.set('');

    /** Defines params for application use. */
const params: SearchWeatherParams = {
      countries: this.countries.trim() || undefined,
      condition_text: this.condition.trim() || undefined,
      page: this.currentPage(),
      per_page: this.perPage(),
      sort_by: this.sortBy,
      order: this.sortOrder,
    };

    this.api.searchWeatherRecords(params).subscribe({
      next: (response) => {
        this.records.set(response.data);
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
            ? error.error?.message ?? 'Unable to search weather records.'
            : 'Unable to search weather records.',
        );

        this.loading.set(false);
      },
    });
  }
}
