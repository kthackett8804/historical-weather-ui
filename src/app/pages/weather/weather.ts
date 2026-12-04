
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocationSuggestions } from '../../components/location-suggestions/location-suggestions';
import { TemperatureColor } from '../../components/temperature-color/temperature-color';
import type { WeatherRecord, GetWeatherRecordsParams } from '../../models';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-weather',
  imports: [RouterLink, LocationSuggestions, TemperatureColor],
  template: `
    <section aria-labelledby="weather-title">
      <h1 id="weather-title">Weather Explorer</h1>

      <button type="button" routerLink="/weather/search">
      Go to Weather Search
      </button>

        <button type="button" routerLink="/weather/nearby">
      Go to Nearby Weather
      </button>

      <p role="status" aria-live="polite">
        @if (loading()) {
          Loading weather records...
        } @else if (error()) {
          {{ error() }}
        } @else {
          {{ totalCount() }} weather record{{ totalCount() === 1 ? '' : 's' }} found.
        }
      </p>

      <form aria-label="Weather filters" (submit)="applyFilters($event)">
        <h2>Search and filter weather records</h2>

        <app-location-suggestions #locationSuggestions />

        <label for="location">Search by location</label>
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

        <label for="country">Country</label>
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

        <h3>Filter by date</h3>

        <label for="date-from">Date from</label>
        <input
          id="date-from"
          type="date"
          [max]="dateTo || null"
          [value]="dateFrom"
          (input)="onDateFromInput($event)"
        />

        <label for="date-to">Date to</label>
        <input
          id="date-to"
          type="date"
          [min]="dateFrom || null"
          [value]="dateTo"
          (input)="onDateToInput($event)"
        />

        <h3>Temperature filters (Celsius)</h3>

        <label for="min-celsius">Minimum temperature (°C)</label>
        <input
          id="min-celsius"
          type="number"
          step="any"
          [value]="minTempCelsius"
          (input)="onMinCelsiusInput($event)"
          placeholder="e.g. 20"
        />

        <label for="max-celsius">Maximum temperature (°C)</label>
        <input
          id="max-celsius"
          type="number"
          step="any"
          [value]="maxTempCelsius"
          (input)="onMaxCelsiusInput($event)"
          placeholder="e.g. 30"
        />

        <h3>Temperature filters (Fahrenheit)</h3>

        <label for="min-fahrenheit">Minimum temperature (°F)</label>
        <input
          id="min-fahrenheit"
          type="number"
          step="any"
          [value]="minTempFahrenheit"
          (input)="onMinFahrenheitInput($event)"
          placeholder="e.g. 68"
        />

        <label for="max-fahrenheit">Maximum temperature (°F)</label>
        <input
          id="max-fahrenheit"
          type="number"
          step="any"
          [value]="maxTempFahrenheit"
          (input)="onMaxFahrenheitInput($event)"
          placeholder="e.g. 86"
        />

        <h3>Sorting</h3>

        <label for="sort-by">Sort records by</label>
        <select
          id="sort-by"
          [value]="selectedSortBy"
          (change)="onSortByChange($event)"
        >
          <option value="date">Date</option>
        </select>

        <label for="sort-order">Sort order</label>
        <select
          id="sort-order"
          [value]="selectedSort"
          (change)="onSortChange($event)"
        >
          <option value="desc">Newest first</option>
          <option value="asc">Oldest first</option>
        </select>

        <button type="submit">Apply filters</button>

        <button type="button" (click)="clearFilters()">
          Clear filters
        </button>
      </form>

      <section aria-labelledby="results-title" class="results">
        <h2 id="results-title">Weather records</h2>

        @if (weatherRecords().length) {
          <ul>
            @for (record of weatherRecords(); track record._id) {
              <li>
                <a [routerLink]="['/weather', record._id]">
                  <h3>{{ record.location_name }}, {{ record.country }}</h3>
                  <p>{{ record.last_updated }} · {{ record.condition_text }}</p>
                  <p>
                    <app-temperature-color [temperature]="record.temperature_celsius" /> ·
                    {{ record.precip_mm }} mm precipitation
                  </p>
                  <span>View weather details</span>
                </a>
              </li>
            }
          </ul>
        } @else if (!loading() && !error()) {
          <p>No weather records match these filters.</p>
        }

        <div class="pagination">
          <button
            type="button"
            (click)="previousPage()"
            [disabled]="currentPage() <= 1 || loading()"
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
      </section>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    form {
      display: grid;
      gap: 0.75rem;
      max-width: 42rem;
      margin-block: 1.5rem;
    }

    input,
    select,
    button {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      font: inherit;
    }

    .results {
      margin-block: 1.5rem;
    }

    ul {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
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
      height: 100%;
      padding: 1rem;
      color: inherit;
      text-decoration: none;
    }

    a:hover {
      border-color: #1d67c8;
    }

    a:focus-visible {
      outline: 3px solid #1d67c8;
      outline-offset: 3px;
    }

    h3 {
      margin-top: 0;
    }

    .pagination {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
      margin-block: 1.5rem;
    }
  `,
})
export class Weather implements OnInit {
  private readonly api = inject(ApiService);
  private readonly pageStorageKey = 'weather-page';
  private readonly filtersStorageKey = 'weather-filters';

  protected weatherRecords = signal<WeatherRecord[]>([]);
  protected totalCount = signal(0);
  protected loading = signal(false);
  protected error = signal('');

  protected currentPage = signal(1);
  protected perPage = signal(20);

  protected locationQuery = '';
  protected selectedCountry = '';

  protected dateFrom = '';
  protected dateTo = '';

  protected minTempCelsius = '';
  protected maxTempCelsius = '';

  protected minTempFahrenheit = '';
  protected maxTempFahrenheit = '';

  protected selectedSortBy = 'date';
  protected selectedSort: 'newest' | 'oldest' = 'newest';

  protected totalPages = () =>
    Math.max(1, Math.ceil(this.totalCount() / this.perPage()));

  ngOnInit(): void {
    this.restoreState();
    this.loadRecords();
  }

  private restoreState(): void {
    const storedPage = Number(sessionStorage.getItem(this.pageStorageKey));
    if (Number.isSafeInteger(storedPage) && storedPage > 0) {
      this.currentPage.set(storedPage);
    }

    const storedFilters = sessionStorage.getItem(this.filtersStorageKey);
    if (!storedFilters) return;

    let parsed: unknown;
    try {
      parsed = JSON.parse(storedFilters);
    } catch (error) {
      if (error instanceof SyntaxError) return;
      throw error;
    }

    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return;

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

  private loadRecords(): void {
    this.loading.set(true);
    this.error.set('');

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

  private toNumber(value: string): number | undefined {
    if (value.trim() === '') {
      return undefined;
    }

    const number = Number(value);
    return Number.isFinite(number) ? number : undefined;
  }

  protected onLocationInput(event: Event): void {
    this.locationQuery = (event.target as HTMLInputElement).value;
  }

  protected onCountryInput(event: Event): void {
    this.selectedCountry = (event.target as HTMLInputElement).value;
  }

  protected onDateFromInput(event: Event): void {
    this.dateFrom = (event.target as HTMLInputElement).value;
  }

  protected onDateToInput(event: Event): void {
    this.dateTo = (event.target as HTMLInputElement).value;
  }

  protected onMinCelsiusInput(event: Event): void {
    this.minTempCelsius = (event.target as HTMLInputElement).value;
  }

  protected onMaxCelsiusInput(event: Event): void {
    this.maxTempCelsius = (event.target as HTMLInputElement).value;
  }

  protected onMinFahrenheitInput(event: Event): void {
    this.minTempFahrenheit = (event.target as HTMLInputElement).value;
  }

  protected onMaxFahrenheitInput(event: Event): void {
    this.maxTempFahrenheit = (event.target as HTMLInputElement).value;
  }

  protected onSortByChange(event: Event): void {
    this.selectedSortBy = (event.target as HTMLSelectElement).value;
  }

  protected onSortChange(event: Event): void {
    this.selectedSort =
      (event.target as HTMLSelectElement).value === 'asc'
        ? 'oldest'
        : 'newest';
  }

  protected onPerPageChange(event: Event): void {
    this.perPage.set(Number((event.target as HTMLSelectElement).value));
    this.currentPage.set(1);
    this.saveState();
    this.loadRecords();
  }

  protected onCustomPerPageChange(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isInteger(value) || value < 1) return;

    this.perPage.set(Math.min(value, 1000));
    this.currentPage.set(1);
    this.saveState();
    this.loadRecords();
  }

  protected onGoToPageChange(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isInteger(value) || value < 1) return;

    this.currentPage.set(Math.min(value, this.totalPages()));
    this.saveState();
    this.loadRecords();
  }

  protected applyFilters(event: Event): void {
    event.preventDefault();

    if (this.dateFrom && this.dateTo && this.dateFrom > this.dateTo) {
      this.error.set('Date from cannot be later than date to.');
      return;
    }

    const minCelsius = this.toNumber(this.minTempCelsius);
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

    const minFahrenheit = this.toNumber(this.minTempFahrenheit);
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

  protected previousPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update((page) => page - 1);
      this.saveState();
      this.loadRecords();
    }
  }

  protected nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update((page) => page + 1);
      this.saveState();
      this.loadRecords();
    }
  }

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
