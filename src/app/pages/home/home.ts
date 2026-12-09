import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LocationSuggestions } from '../../components/location-suggestions/location-suggestions';
import { MonthlyTrendChart } from '../../components/monthly-trend-chart/monthly-trend-chart';
import { TemperatureColor } from '../../components/temperature-color/temperature-color';
import type {
  FavouriteWeatherRecord,
  MonthlyWeatherTrend,
  WeatherRecord,
} from '../../models';
import { ApiAuthService } from '../../services/api-auth.service';
import { ApiService } from '../../services/api.service';

/** Angular class that implements home behavior. */
@Component({
  selector: 'app-home',
  imports: [FormsModule, LocationSuggestions, MonthlyTrendChart, TemperatureColor],
  template: `
    <section class="dashboard" aria-labelledby="dashboard-title">
      <header class="page-header">
        <div>
          <h1 id="dashboard-title">Dashboard</h1>
          <p class="subtitle">Weather Atlas overview</p>
        </div>

        <form class="filter" (ngSubmit)="applyCountryFilter()">
          <label for="country" class="visually-hidden">Filter by country</label>
          <app-location-suggestions #locationSuggestions />
          <input
            id="country"
            name="country"
            type="search"
            maxlength="100"
            list="weather-country-options"
            autocomplete="off"
            [(ngModel)]="country"
            (focus)="locationSuggestions.load()"
            placeholder="Filter by country"
          />
          <button type="submit" class="btn btn-primary" [disabled]="loading()">
            {{ loading() ? 'Loading…' : 'Apply' }}
          </button>
          @if (country.trim()) {
            <button type="button" class="btn" (click)="clearFilter()" [disabled]="loading()">
              Clear
            </button>
          }
        </form>
      </header>

      <section aria-labelledby="summary-title">
        <h2 id="summary-title">Summary</h2>

        @if (loading()) {
          <p class="state" role="status">Loading weather data…</p>
        } @else if (error()) {
          <p class="state state-error" role="alert">{{ error() }}</p>
        } @else if (latestRecord(); as record) {
          <dl class="stats">
            <div class="stat">
              <dt>Weather records</dt>
              <dd class="stat-value">{{ totalCount() }}</dd>
              <dd class="stat-note">{{ activeFilter() || 'All countries' }}</dd>
            </div>

            <div class="stat">
              <dt>Latest location</dt>
              <dd class="stat-value">{{ record.location_name }}</dd>
              <dd class="stat-note">{{ record.country }}</dd>
            </div>

            <div class="stat">
              <dt>Latest temperature</dt>
              <dd class="stat-value">
                <app-temperature-color [temperature]="record.temperature_celsius" />
              </dd>
              <dd class="stat-note">{{ record.condition_text }}</dd>
            </div>
          </dl>
        } @else {
          <p class="state" role="status">No weather records are available.</p>
        }
      </section>

      <div class="columns">
        <section aria-labelledby="trends-title">
          <div class="section-heading">
            <h2 id="trends-title">Monthly trends</h2>
            @if (trendCountry()) {
              <span class="badge">{{ trendCountry() }}</span>
            }
          </div>

          @if (trendLoading()) {
            <p class="state" role="status">Loading monthly trends…</p>
          } @else if (trendError()) {
            <p class="state state-error" role="alert">{{ trendError() }}</p>
          } @else {
            @defer (on immediate) {
              <app-monthly-trend-chart [trends]="trends()" />
            } @placeholder {
              <p class="state" role="status">Preparing monthly trends chart…</p>
            }
          }
        </section>

        <section aria-labelledby="favourites-title">
          <h2 id="favourites-title">Favourite locations</h2>

          @if (favouritesLoading()) {
            <p class="state" role="status">Loading favourite weather…</p>
          } @else if (favouritesError()) {
            <p class="state state-error" role="alert">{{ favouritesError() }}</p>
          } @else if (favourites().length) {
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Location</th>
                    <th scope="col" class="num">Temp</th>
                    <th scope="col">Conditions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (favourite of favourites(); track favourite.country + favourite.location_name) {
                    <tr>
                      <th scope="row">
                        {{ favourite.location_name }}
                        <span class="muted">{{ favourite.country }}</span>
                      </th>
                      <td class="num">
                        <app-temperature-color [temperature]="favourite.temperature_celsius" />
                      </td>
                      <td>{{ favourite.condition_text }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else if (!hasSession()) {
            <p class="state">Sign in to see weather for your favourite locations.</p>
          } @else {
            <p class="state">You haven't added any favourite locations yet.</p>
          }
        </section>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
      --ink: #1b2a3a;
      --ink-muted: #5b6b7d;
      --line: #dfe5ec;
      --surface: #ffffff;
      --surface-alt: #f5f7fa;
      --accent: #1f5f99;
      --accent-ink: #ffffff;
      --danger: #a4262c;
      --danger-bg: #fdf3f3;
      color: var(--ink);
    }

    .dashboard {
      display: flex;
      flex-direction: column;
      gap: 2.5rem;
      max-width: 72rem;
    }

    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }

    /* Header */
    .page-header {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 1rem;
    }
    h1 { margin: 0; font-size: 1.75rem; font-weight: 650; letter-spacing: -0.01em; }
    h2 { margin: 0 0 1rem; font-size: 1.05rem; font-weight: 600; }
    .subtitle { margin: 0.25rem 0 0; color: var(--ink-muted); font-size: 0.95rem; }

    /* Filter */
    .filter { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    input[type='search'] {
      min-width: 15rem;
      padding: 0.55rem 0.75rem;
      border: 1px solid var(--line);
      border-radius: 6px;
      background: var(--surface);
      color: var(--ink);
      font: inherit;
    }
    input::placeholder { color: #8895a5; }

    .btn {
      padding: 0.55rem 1rem;
      border: 1px solid var(--line);
      border-radius: 6px;
      background: var(--surface);
      color: var(--ink);
      font: inherit;
      font-weight: 500;
      cursor: pointer;
    }
    .btn:hover:not(:disabled) { background: var(--surface-alt); }
    .btn-primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
    .btn-primary:hover:not(:disabled) { background: #194e7e; }
    .btn:disabled { opacity: 0.55; cursor: not-allowed; }

    input:focus-visible,
    .btn:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    /* Summary stats */
    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
      margin: 0;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--surface);
      overflow: hidden;
    }
    .stat { padding: 1.25rem 1.5rem; }
    .stat + .stat { border-left: 1px solid var(--line); }
    .stat dt { color: var(--ink-muted); font-size: 0.875rem; }
    .stat dd { margin: 0; }
    .stat-value { margin-top: 0.35rem; font-size: 1.5rem; font-weight: 650; line-height: 1.2; }
    .stat-note { margin-top: 0.25rem; color: var(--ink-muted); font-size: 0.9rem; }

    /* Two-column lower area */
    .columns {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
      gap: 2rem;
      align-items: start;
    }
    .section-heading { display: flex; align-items: baseline; gap: 0.75rem; }
    .badge {
      margin-bottom: 1rem;
      padding: 0.1rem 0.55rem;
      border-radius: 999px;
      background: var(--surface-alt);
      border: 1px solid var(--line);
      color: var(--ink-muted);
      font-size: 0.8rem;
    }

    /* Tables */
    .table-wrap {
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--surface);
      overflow-x: auto;
    }
    table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
    th, td { padding: 0.7rem 1rem; text-align: left; }
    thead th {
      background: var(--surface-alt);
      border-bottom: 1px solid var(--line);
      color: var(--ink-muted);
      font-size: 0.82rem;
      font-weight: 600;
    }
    tbody tr + tr > * { border-top: 1px solid var(--line); }
    tbody th { font-weight: 500; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .muted { display: block; color: var(--ink-muted); font-size: 0.82rem; font-weight: 400; }

    /* States */
    .state {
      margin: 0;
      padding: 1rem 1.25rem;
      border: 1px dashed var(--line);
      border-radius: 8px;
      color: var(--ink-muted);
    }
    .state-error {
      border: 1px solid #efc7c9;
      background: var(--danger-bg);
      color: var(--danger);
    }

    @media (max-width: 600px) {
      .stat + .stat { border-left: 0; border-top: 1px solid var(--line); }
      input[type='search'] { flex: 1 1 100%; min-width: 0; }
    }
  `,
})
export class Home implements OnInit {
  /** api used by this component or service; */
  private readonly api = inject(ApiService);
  /** auth used by this component or service; */
  private readonly auth = inject(ApiAuthService);
  /** destroy Ref used by this component or service; */
  private readonly destroyRef = inject(DestroyRef);

  /** country used by this component or service; */
  protected country = '';

  /** latest Record used by this component or service; */
  protected latestRecord = signal<WeatherRecord | null>(null);
  /** total Count used by this component or service; */
  protected totalCount = signal(0);
  /** active Filter used by this component or service; */
  protected activeFilter = signal('');
  /** loading used by this component or service; */
  protected loading = signal(false);
  /** error used by this component or service; */
  protected error = signal('');

  /** trends used by this component or service; */
  protected trends = signal<MonthlyWeatherTrend[]>([]);
  /** trend Country used by this component or service; */
  protected trendCountry = signal('');
  /** trend Loading used by this component or service; */
  protected trendLoading = signal(false);
  /** trend Error used by this component or service; */
  protected trendError = signal('');

  /** favourites used by this component or service; */
  protected favourites = signal<FavouriteWeatherRecord[]>([]);
  /** favourites Loading used by this component or service; */
  protected favouritesLoading = signal(false);
  /** favourites Error used by this component or service; */
  protected favouritesError = signal('');
  /** has Session used by this component or service; */
  protected hasSession = signal(false);

  /**
   * Runs ng on init data or state.
   */
  ngOnInit(): void {
    this.loadWeatherSummary();

    this.auth.session$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((session) => {
        this.hasSession.set(session !== null);

        if (session) {
          this.loadFavouriteWeather();
        } else {
          this.favourites.set([]);
          this.favouritesError.set('');
          this.favouritesLoading.set(false);
        }
      });
  }

  /**
   * Runs apply country filter data or state.
   */
  protected applyCountryFilter(): void {
    this.loadWeatherSummary();
  }

  /**
   * Deletes clear filter data or state.
   */
  protected clearFilter(): void {
    this.country = '';
    this.loadWeatherSummary();
  }

  /**
   * Retrieves load weather summary data or state.
   */
  private loadWeatherSummary(): void {
    this.loading.set(true);
    this.error.set('');
    this.trendError.set('');
    this.trends.set([]);

    /** Defines selected Country for application use. */
const selectedCountry = this.country.trim();

    // Only the newest record and the total count are needed for the summary,
    // so request a single record instead of paging through the data.
    this.api.getWeatherRecords({
      ...(selectedCountry ? { country: selectedCountry } : {}),
      page: 1,
      per_page: 1,
      sort_by: 'date',
      order: 'desc',
    }).subscribe({
      next: (response) => {
              /** Defines latest for application use. */
  const latest = response.data[0] ?? null;

        this.latestRecord.set(latest);
        this.totalCount.set(response.total_count);
        this.activeFilter.set(selectedCountry);
        this.loading.set(false);

        if (latest?.country) {
          this.loadMonthlyTrend(latest.country);
        } else {
          this.trendCountry.set('');
          this.trendLoading.set(false);
        }
      },
      error: (error: unknown) => {
        this.error.set(
          this.errorMessage(error, 'Unable to load dashboard weather data.')
        );
        this.loading.set(false);
        this.latestRecord.set(null);
        this.totalCount.set(0);
        this.trendCountry.set('');
        this.trendLoading.set(false);
      },
    });
  }

  /**
   * Retrieves load monthly trend data or state.
   * @param country The country name.
   */
  private loadMonthlyTrend(country: string): void {
    this.trendLoading.set(true);
    this.trendError.set('');
    this.trendCountry.set(country);

    this.api.getMonthlyTrend(country).subscribe({
      next: (response) => {
        this.trends.set(response.monthly_trend);
        this.trendLoading.set(false);
      },
      error: (error: unknown) => {
        this.trendError.set(
          this.errorMessage(error, 'Unable to load monthly weather trends.')
        );
        this.trendLoading.set(false);
      },
    });
  }

  /**
   * Retrieves load favourite weather data or state.
   */
  private loadFavouriteWeather(): void {
    this.favouritesLoading.set(true);
    this.favouritesError.set('');

    this.api.getFavouritesWeather().subscribe({
      next: (response) => {
        this.favourites.set(response.weather_records);
        this.favouritesLoading.set(false);
      },
      error: (error: unknown) => {
        this.favouritesError.set(
          this.errorMessage(error, 'Unable to load favourite weather.')
        );
        this.favouritesLoading.set(false);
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