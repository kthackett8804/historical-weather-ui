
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

@Component({
  selector: 'app-weather-search',
  imports: [RouterLink, LocationSuggestions, TemperatureColor],
  template: `
    <section aria-labelledby="search-title">
      <h1 id="search-title">Weather Search</h1>

      <button type="button" routerLink="/weather">
        Go back to Weather Explorer
      </button>

      <p role="status" aria-live="polite">
        @if (loading()) {
          Searching weather records...
        } @else if (error()) {
          {{ error() }}
        } @else {
          {{ totalCount() }} weather record{{ totalCount() === 1 ? '' : 's' }} found.
        }
      </p>

      <form aria-label="Search weather records" (submit)="searchRecords($event)">
        <h2>Search filters</h2>

        <app-location-suggestions #locationSuggestions />

        <label for="countries">Countries</label>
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

        <label for="condition">Weather condition</label>
        <input
          id="condition"
          type="text"
          maxlength="100"
          placeholder="e.g. Partly cloudy"
          [value]="condition"
          (input)="onConditionInput($event)"
        />

        <h2>Customise results</h2>

        <label for="sort-by">Sort by</label>
        <select
          id="sort-by"
          [value]="sortBy"
          (change)="onSortByChange($event)"
        >
          <option value="date">Date</option>
        </select>

        <label for="order">Sort order</label>
        <select
          id="order"
          [value]="sortOrder"
          (change)="onSortOrderChange($event)"
        >
          <option value="desc">Newest first</option>
          <option value="asc">Oldest first</option>
        </select>

        <label for="search-custom-per-page">Records per page</label>
        <input
          id="search-custom-per-page"
          type="number"
          min="1"
          max="1000"
          [value]="perPage()"
          (change)="changePerPage($event)"
        />

        <button type="submit" [disabled]="loading()">
          {{ loading() ? 'Searching...' : 'Search' }}
        </button>

        <button
          type="button"
          (click)="clearSearch()"
          [disabled]="loading()"
        >
          Clear filters
        </button>
      </form>

      @if (records().length) {
        <h2>Search results</h2>

        <ul>
          @for (record of records(); track record._id) {
            <li>
              <a [routerLink]="['/weather', record._id]">
                <h3>{{ record.location_name }}, {{ record.country }}</h3>
                <p>{{ record.last_updated }} · {{ record.condition_text }}</p>
                <p><app-temperature-color [temperature]="record.temperature_celsius" /></p>
              </a>
            </li>
          }
        </ul>
      } @else if (!loading() && !error()) {
        <p>No weather records found.</p>
      }

      @if (totalCount() > 0) {
        <nav aria-label="Weather search pagination">
          <button
            type="button"
            (click)="previousPage()"
            [disabled]="currentPage() === 1 || loading()"
          >
            Previous
          </button>

          <span>
            Page {{ currentPage() }} of {{ totalPages() }}
          </span>

          <button
            type="button"
            (click)="nextPage()"
            [disabled]="currentPage() >= totalPages() || loading()"
          >
            Next
          </button>

          <label for="search-go-to-page">Go to page</label>
          <input
            id="search-go-to-page"
            type="number"
            min="1"
            [max]="totalPages()"
            [value]="currentPage()"
            (change)="goToPage($event)"
          />
        </nav>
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
      max-width: 36rem;
      margin-block: 1.5rem;
    }

    input,
    select,
    button {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      font: inherit;
    }

    ul {
      display: grid;
      gap: 1rem;
      padding: 0;
      list-style: none;
    }

    li {
      border: 1px solid #d7e0ed;
      background: white;
    }

    a {
      display: block;
      padding: 1rem;
      color: inherit;
      text-decoration: none;
    }

    a:hover {
      background: #f5f8fc;
    }

    nav {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 1rem;
      margin-block: 1.5rem;
    }
  `,
})
export class WeatherSearch implements OnInit {
  private readonly api = inject(ApiService);
  private readonly pageStorageKey = 'weather-search-page';
  private readonly filtersStorageKey = 'weather-search-filters';

  protected countries = '';
  protected condition = '';

  protected sortBy: SearchWeatherParams['sort_by'] = 'date';
  protected sortOrder: SearchWeatherParams['order'] = 'desc';

  protected records = signal<WeatherRecord[]>([]);
  protected totalCount = signal(0);
  protected loading = signal(false);
  protected error = signal('');

  protected currentPage = signal(1);
  protected perPage = signal(10);

  protected totalPages = () =>
    Math.max(1, Math.ceil(this.totalCount() / this.perPage()));

  ngOnInit(): void {
    const storedPage = Number(sessionStorage.getItem(this.pageStorageKey));
    if (Number.isSafeInteger(storedPage) && storedPage > 0) {
      this.currentPage.set(storedPage);
    }

    if (this.restoreFilters()) {
      this.loadRecords();
    }
  }

  protected onCountriesInput(event: Event): void {
    this.countries = (event.target as HTMLInputElement).value;
  }

  protected onConditionInput(event: Event): void {
    this.condition = (event.target as HTMLInputElement).value;
  }

  protected onSortByChange(event: Event): void {
    this.sortBy = (event.target as HTMLSelectElement).value as
      SearchWeatherParams['sort_by'];

    this.currentPage.set(1);
    this.saveState();
  }

  protected onSortOrderChange(event: Event): void {
    this.sortOrder = (event.target as HTMLSelectElement).value as
      SearchWeatherParams['order'];

    this.currentPage.set(1);
    this.saveState();
  }

  protected changePerPage(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isInteger(value) || value < 1) return;

    this.perPage.set(Math.min(value, 1000));
    this.currentPage.set(1);
    this.saveState();
    this.loadRecords();
  }

  protected goToPage(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isInteger(value) || value < 1) return;

    this.currentPage.set(Math.min(value, this.totalPages()));
    this.saveState();
    this.loadRecords();
  }

  protected searchRecords(event: Event): void {
    event.preventDefault();

    this.currentPage.set(1);
    this.saveState();
    this.loadRecords();
  }

  protected previousPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update(page => page - 1);
      this.saveState();
      this.loadRecords();
    }
  }

  protected nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(page => page + 1);
      this.saveState();
      this.loadRecords();
    }
  }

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

  private restoreFilters(): boolean {
    const storedFilters = sessionStorage.getItem(this.filtersStorageKey);
    if (!storedFilters) return false;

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

    const filters = parsed as Record<string, unknown>;
    this.countries =
      typeof filters['countries'] === 'string' ? filters['countries'].slice(0, 100) : '';
    this.condition =
      typeof filters['condition'] === 'string' ? filters['condition'].slice(0, 100) : '';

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

  private loadRecords(): void {
    this.loading.set(true);
    this.error.set('');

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
