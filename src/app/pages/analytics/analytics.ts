import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { LocationSuggestions } from '../../components/location-suggestions/location-suggestions';
import { MonthlyTrendChart } from '../../components/monthly-trend-chart/monthly-trend-chart';
import { TemperatureColor } from '../../components/temperature-color/temperature-color';
import type {
  AirQualityRankingParams,
  AirQualityRankingResponse,
  CountrySummary,
  DaylightAnomaliesParams,
  DaylightAnomaliesResponse,
  DaylightHoursEntry,
  ExtremeWeatherResponse,
  MoonPhaseDistributionResponse,
  MonthlyWeatherTrend,
  PollutantAverage,
  ReviewStatsResponse,
  SortOrder,
  WeatherRecord,
} from '../../models';
import { ApiService } from '../../services/api.service';

/** Type alias for tab Id values. */
type TabId = 'country' | 'extremes' | 'air' | 'reviews' | 'daylight';

/** Angular class that implements analytics behavior. */
@Component({
  selector: 'app-analytics',
  imports: [FormsModule, LocationSuggestions, MonthlyTrendChart, TemperatureColor],
  template: `
    <section aria-labelledby="analytics-title">
      <header class="page-heading">
        <p class="eyebrow">WEATHER ATLAS</p>
        <h1 id="analytics-title">Analytics</h1>
      </header>

      <div class="tabs" role="tablist" aria-label="Analytics sections">
        @for (tab of tabs; track tab.id) {
          <button
            type="button"
            role="tab"
            class="tab"
            [id]="'tab-' + tab.id"
            [attr.aria-selected]="activeTab() === tab.id"
            [attr.aria-controls]="'panel-' + tab.id"
            [attr.tabindex]="activeTab() === tab.id ? 0 : -1"
            (click)="selectTab(tab.id)"
            (keydown)="onTabKeydown($event, $index)"
          >
            {{ tab.label }}
          </button>
        }
      </div>

      <div
        class="panel"
        role="tabpanel"
        [id]="'panel-' + activeTab()"
        [attr.aria-labelledby]="'tab-' + activeTab()"
        tabindex="0"
      >
        @switch (activeTab()) {
          <!-- ───────────── COUNTRY ───────────── -->
          @case ('country') {
            <h2>Country summary</h2>

            <form class="inline-form" (ngSubmit)="loadCountryAnalytics()">
              <div class="field">
                <label for="analytics-country">Country</label>
                <app-location-suggestions #locationSuggestions />
                <input
                  id="analytics-country"
                  name="country"
                  type="text"
                  required
                  maxlength="100"
                  list="weather-country-options"
                  autocomplete="off"
                  [ngModel]="country"
                  (input)="onCountryInput($event)"
                  (focus)="locationSuggestions.load()"
                />
              </div>
              <button type="submit" [disabled]="countryLoading()">Load country analytics</button>
            </form>

            @if (countryLoading()) {
              <p role="status">Loading country analytics...</p>
            } @else if (countryError()) {
              <p role="alert">{{ countryError() }}</p>
            } @else if (summary(); as result) {
              <p class="lead">{{ result.country }} · {{ result.distinct_locations }} locations</p>

              <div class="grid">
                <div class="card">
                  <h3>Temperature</h3>
                  <p>
                    Average:
                    <app-temperature-color [temperature]="result.avg_temperature" />
                  </p>
                  <p>
                    Range:
                    <app-temperature-color [temperature]="result.min_temperature" /> to
                    <app-temperature-color [temperature]="result.max_temperature" />
                  </p>
                </div>

                <div class="card">
                  <h3>Humidity and wind</h3>
                  <p>Average humidity: {{ result.avg_humidity }}%</p>
                  <p>Average wind: {{ result.avg_wind_speed }} km/h</p>
                </div>

                <div class="card">
                  <h3>Pollutant averages</h3>
                  @if (pollutants().length) {
                    <ul class="scroll-list">
                      @for (pollutant of pollutants(); track pollutant.pollutant) {
                        <li>
                          {{ pollutant.pollutant }}: {{ pollutant.avg_value }}
                          ({{ pollutant.readings }} readings)
                        </li>
                      }
                    </ul>
                  } @else {
                    <p>No pollutant readings available for this country.</p>
                  }
                </div>

                @if (moonPhases(); as phases) {
                  <div class="card">
                    <h3>Moon and astronomy</h3>
                    <p>Average moon illumination: {{ phases.avg_moon_illumination }}%</p>
                    <p>
                      Events: {{ phases.astronomical_event_occurs['true'] }} occur,
                      {{ phases.astronomical_event_occurs['false'] }} do not,
                      {{ phases.astronomical_event_occurs['null'] }} unspecified
                    </p>
                    <ul class="scroll-list">
                      @for (phase of phases.phase_distribution; track phase.moon_phase) {
                        <li>
                          {{ phase.moon_phase }}: {{ phase.count }} records,
                          {{ phase.avg_illumination }}% avg
                        </li>
                      }
                    </ul>
                  </div>
                }
              </div>

              <div class="card wide">
                <h3>Monthly trends</h3>
                @defer (on immediate) {
                  <app-monthly-trend-chart [trends]="monthlyTrend()" />
                } @placeholder {
                  <p role="status">Preparing monthly trends chart…</p>
                }
              </div>
            } @else {
              <p>Choose a country to load country-specific analytics.</p>
            }
          }

          <!-- ───────────── EXTREMES ───────────── -->
          @case ('extremes') {
            <h2>Extreme weather</h2>

            <form class="inline-form" (ngSubmit)="loadExtremeWeather()">
              <div class="field">
                <label for="extreme-limit">Results per category</label>
                <input
                  id="extreme-limit"
                  name="extremeLimit"
                  type="number"
                  min="1"
                  step="1"
                  required
                  [(ngModel)]="extremeLimit"
                />
              </div>
              <button type="submit" [disabled]="extremeLoading()">Apply limit</button>
            </form>

            @if (extremeLoading()) {
              <p role="status">Loading extreme weather...</p>
            } @else if (extremeError()) {
              <p role="alert">{{ extremeError() }}</p>
            } @else if (extremes(); as data) {
              <div class="grid">
                <div class="card">
                  <h3>Hottest</h3>
                  <ul class="scroll-list">
                    @for (record of data.hottest; track record.country + record.location_name) {
                      <li>
                        {{ record.location_name }}, {{ record.country }} ·
                        <app-temperature-color [temperature]="record.temperature_celsius" />
                      </li>
                    }
                  </ul>
                </div>

                <div class="card">
                  <h3>Coldest</h3>
                  <ul class="scroll-list">
                    @for (record of data.coldest; track record.country + record.location_name) {
                      <li>
                        {{ record.location_name }}, {{ record.country }} ·
                        <app-temperature-color [temperature]="record.temperature_celsius" />
                      </li>
                    }
                  </ul>
                </div>

                <div class="card">
                  <h3>Windiest</h3>
                  <ul class="scroll-list">
                    @for (record of data.windiest; track record.country + record.location_name) {
                      <li>{{ record.location_name }}, {{ record.country }} · {{ record.wind_kph }} km/h</li>
                    }
                  </ul>
                </div>

                <div class="card">
                  <h3>Highest UV</h3>
                  <ul class="scroll-list">
                    @for (record of data.highest_uv; track record.country + record.location_name) {
                      <li>{{ record.location_name }}, {{ record.country }} · UV {{ record.uv_index }}</li>
                    }
                  </ul>
                </div>
              </div>
            } @else {
              <p>Load extreme weather results to view the rankings.</p>
            }
          }

          <!-- ───────────── AIR QUALITY ───────────── -->
          @case ('air') {
            <h2>Air quality ranking</h2>

            <form class="inline-form" (ngSubmit)="loadAirQualityRanking()">
              <div class="field">
                <label for="ranking-index">Air quality index</label>
                <input
                  id="ranking-index"
                  name="rankingIndex"
                  type="text"
                  placeholder="Optional index"
                  maxlength="100"
                  [(ngModel)]="rankingIndex"
                />
              </div>

              <div class="field">
                <label for="ranking-order">Order</label>
                <select id="ranking-order" name="rankingOrder" [(ngModel)]="rankingOrder">
                  <option value="desc">Highest average AQI first</option>
                  <option value="asc">Lowest average AQI first</option>
                </select>
              </div>

              <button type="submit" [disabled]="rankingLoading()">Apply filters</button>
            </form>

            @if (rankingLoading()) {
              <p role="status">Loading air quality ranking...</p>
            } @else if (rankingError()) {
              <p role="alert">{{ rankingError() }}</p>
            } @else if (ranking(); as data) {
              <p class="lead">
                Index: {{ data.index }} · ordered
                {{ data.order === 'desc' ? 'highest first' : 'lowest first' }}
              </p>

              @if (data.ranking.length) {
                <ol class="scroll-list tall">
                  @for (entry of data.ranking; track entry.country) {
                    <li>
                      {{ entry.country }}: average index {{ entry.avg_aqi }}
                      ({{ entry.readings }} readings)
                    </li>
                  }
                </ol>
              } @else {
                <p>No countries found for these filters.</p>
              }
            } @else {
              <p>No air-quality ranking data available.</p>
            }
          }

          <!-- ───────────── REVIEWS ───────────── -->
          @case ('reviews') {
            <h2>Review statistics</h2>

            <form class="inline-form" (ngSubmit)="loadReviewStats()">
              <div class="field">
                <label for="min-reviews">Minimum number of reviews</label>
                <input
                  id="min-reviews"
                  name="minReviews"
                  type="number"
                  min="0"
                  step="1"
                  required
                  [(ngModel)]="minReviews"
                />
              </div>
              <button type="submit" [disabled]="reviewLoading()">Apply filter</button>
            </form>

            @if (reviewLoading()) {
              <p role="status">Loading review statistics...</p>
            } @else if (reviewError()) {
              <p role="alert">{{ reviewError() }}</p>
            } @else if (reviewStats(); as stats) {
              <p class="lead">
                {{ stats.count }} locations with at least {{ stats.min_reviews }} reviews
              </p>

              @if (stats.locations.length) {
                <div class="grid">
                  @for (location of stats.locations; track location.country + location.location_name) {
                    <div class="card">
                      <strong>{{ location.location_name }}, {{ location.country }}</strong>
                      <div
                        class="review-rating"
                        role="img"
                        [attr.aria-label]="location.avg_rating + ' out of 5 stars'"
                      >
                        @for (star of starIndexes(location.avg_rating); track star) {
                          <img src="/imgs/star.png" alt="" width="20" height="20" />
                        }
                        <span class="rating-value">{{ location.avg_rating }}/5</span>
                      </div>
                      <p>Total reviews: {{ location.total_reviews }}</p>
                    </div>
                  }
                </div>
              } @else {
                <p>No locations meet the minimum review requirement.</p>
              }
            } @else {
              <p>Load review statistics to view the results.</p>
            }
          }

          <!-- ───────────── DAYLIGHT ───────────── -->
          @case ('daylight') {
            <h2>Daylight</h2>

            <div class="grid two">
              <div class="card">
                <h3>Daylight hours</h3>

                <form class="inline-form" (ngSubmit)="loadDaylightHours()">
                  <div class="field">
                    <label for="daylight-group">Group results by</label>
                    <select id="daylight-group" name="daylightGroup" [(ngModel)]="daylightGroup">
                      <option value="country">Country</option>
                      <option value="month">Month</option>
                    </select>
                  </div>
                  <button type="submit" [disabled]="daylightLoading()">Apply grouping</button>
                </form>

                @if (daylightLoading()) {
                  <p role="status">Loading daylight hours...</p>
                } @else if (daylightError()) {
                  <p role="alert">{{ daylightError() }}</p>
                } @else if (daylight().length) {
                  <ul class="scroll-list tall">
                    @for (entry of daylight(); track entry.country || entry.year + '-' + entry.month) {
                      <li>
                        {{ entry.country || entry.year + '-' + entry.month }}:
                        {{ entry.avg_daylight_hours }} hours average
                      </li>
                    }
                  </ul>
                } @else {
                  <p>No daylight data available.</p>
                }
              </div>

              <div class="card">
                <h3>Daylight anomalies</h3>
                <p class="hint">Records where the stored sunset is earlier than the stored sunrise.</p>

                <form class="inline-form" (ngSubmit)="loadDaylightAnomalies()">
                  <div class="field">
                    <label for="anomaly-page">Page</label>
                    <input
                      id="anomaly-page"
                      name="anomalyPage"
                      type="number"
                      min="1"
                      step="1"
                      required
                      [(ngModel)]="anomalyPage"
                    />
                  </div>
                  <div class="field">
                    <label for="anomaly-per-page">Per page</label>
                    <input
                      id="anomaly-per-page"
                      name="anomalyPerPage"
                      type="number"
                      min="1"
                      step="1"
                      required
                      [(ngModel)]="anomalyPerPage"
                    />
                  </div>
                  <button type="submit" [disabled]="anomalyLoading()">Load anomalies</button>
                </form>

                @if (anomalyLoading()) {
                  <p role="status">Loading daylight anomalies...</p>
                } @else if (anomalyError()) {
                  <p role="alert">{{ anomalyError() }}</p>
                } @else if (daylightAnomalies(); as anomalies) {
                  <p class="lead">
                    Page {{ anomalies.page }} of {{ anomalies.total_pages }} ·
                    {{ anomalies.total_count }} records
                  </p>

                  @if (anomalies.data.length) {
                    <ul class="scroll-list tall">
                      @for (record of anomalies.data; track record._id) {
                        <li>
                          <strong>{{ record.location_name }}, {{ record.country }}</strong>
                          <div>Date: {{ record.last_updated }}</div>
                          <div>
                            Sunrise: {{ astronomicalEventTime(record, 'sunrise') }} · Sunset:
                            {{ astronomicalEventTime(record, 'sunset') }}
                          </div>
                        </li>
                      }
                    </ul>
                  } @else {
                    <p>No daylight anomalies found on this page.</p>
                  }

                  <div class="pager">
                    <button
                      type="button"
                      (click)="previousAnomalyPage()"
                      [disabled]="anomalyPage <= 1 || anomalyLoading()"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      (click)="nextAnomalyPage()"
                      [disabled]="anomalyPage >= anomalies.total_pages || anomalyLoading()"
                    >
                      Next
                    </button>
                  </div>
                } @else {
                  <p>Load daylight anomalies to view the results.</p>
                }
              </div>
            </div>
          }
        }
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .page-heading {
      margin-bottom: 1.25rem;
    }

    .eyebrow {
      margin: 0 0 0.25rem;
      color: #536b87;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.08em;
    }

    /* Tabs */
    .tabs {
      display: flex;
      gap: 0.25rem;
      overflow-x: auto;
      border-bottom: 2px solid #d7e0ed;
    }

    .tab {
      flex: 0 0 auto;
      min-height: 2.75rem;
      padding: 0.5rem 1rem;
      border: 0;
      border-bottom: 3px solid transparent;
      margin-bottom: -2px;
      background: none;
      color: #455468;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }

    .tab:hover {
      color: #1e3a5f;
      background: #f1f5fb;
    }

    .tab[aria-selected='true'] {
      color: #1e3a5f;
      border-bottom-color: #2563eb;
    }

    .panel {
      padding: 1.25rem;
      border: 1px solid #d7e0ed;
      border-top: 0;
      background: white;
    }

    .panel h2 {
      margin-top: 0;
    }

    /* Forms */
    .inline-form {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 0.75rem;
      margin-block: 0.75rem 1.25rem;
    }

    .field {
      display: grid;
      gap: 0.25rem;
      min-width: 12rem;
      flex: 1 1 12rem;
      max-width: 22rem;
    }

    input,
    select,
    button {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      font: inherit;
    }

    button:focus-visible,
    input:focus-visible,
    select:focus-visible,
    .tab:focus-visible,
    .panel:focus-visible {
      outline: 3px solid #2563eb;
      outline-offset: 2px;
    }

    button:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }

    /* Layout */
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
      gap: 1rem;
    }

    .grid.two {
      grid-template-columns: repeat(auto-fit, minmax(21rem, 1fr));
      align-items: start;
    }

    .card {
      padding: 1rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: #f8fafd;
    }

    .card h3 {
      margin-top: 0;
    }

    .card.wide {
      margin-top: 1rem;
    }

    .lead {
      font-weight: 600;
    }

    .hint {
      margin-top: 0;
      color: #455468;
      font-size: 0.875rem;
    }

    ul,
    ol {
      display: grid;
      gap: 0.5rem;
      margin: 0;
      padding-left: 1.25rem;
    }

    .scroll-list {
      max-height: 14rem;
      overflow-y: auto;
    }

    .scroll-list.tall {
      max-height: 24rem;
    }

    .pager {
      display: flex;
      gap: 0.5rem;
      margin-top: 0.75rem;
    }

    .review-rating {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      margin-block: 0.25rem;
    }

    .review-rating img {
      display: block;
      width: 1.25rem;
      height: 1.25rem;
    }

    .rating-value {
      margin-left: 0.25rem;
      color: #455468;
      font-size: 0.875rem;
    }
  `,
})
export class Analytics implements OnInit {
  /** api used by this component or service; */
  private readonly api = inject(ApiService);

  /** tabs used by this component or service; */
  /** Analytics tab definitions for the available dashboard views. */
  protected readonly tabs: { id: TabId; label: string }[] = [
    { id: 'country', label: 'Country' },
    { id: 'extremes', label: 'Extreme weather' },
    { id: 'air', label: 'Air quality' },
    { id: 'reviews', label: 'Reviews' },
    { id: 'daylight', label: 'Daylight' },
  ];

  /** active Tab used by this component or service; */
  protected activeTab = signal<TabId>('country');

  /** Tabs whose data has already been requested, so each loads only once. */
  private readonly loadedTabs = new Set<TabId>(['country']);

  /** country used by this component or service; */
  protected country = '';
  /** extreme Limit used by this component or service; */
  protected extremeLimit = 10;
  /** min Reviews used by this component or service; */
  protected minReviews = 0;

  /** ranking Index used by this component or service; */
  protected rankingIndex = '';
  /** ranking Order used by this component or service; */
  protected rankingOrder: SortOrder = 'desc';

  /** daylight Group used by this component or service; */
  protected daylightGroup: 'country' | 'month' = 'country';

  /** anomaly Page used by this component or service; */
  protected anomalyPage = 1;
  /** anomaly Per Page used by this component or service; */
  protected anomalyPerPage = 10;

  /** country Loading used by this component or service; */
  protected countryLoading = signal(false);
  /** country Error used by this component or service; */
  protected countryError = signal('');

  /** extreme Loading used by this component or service; */
  protected extremeLoading = signal(false);
  /** extreme Error used by this component or service; */
  protected extremeError = signal('');

  /** ranking Loading used by this component or service; */
  protected rankingLoading = signal(false);
  /** ranking Error used by this component or service; */
  protected rankingError = signal('');

  /** review Loading used by this component or service; */
  protected reviewLoading = signal(false);
  /** review Error used by this component or service; */
  protected reviewError = signal('');

  /** daylight Loading used by this component or service; */
  protected daylightLoading = signal(false);
  /** daylight Error used by this component or service; */
  protected daylightError = signal('');

  /** anomaly Loading used by this component or service; */
  protected anomalyLoading = signal(false);
  /** anomaly Error used by this component or service; */
  protected anomalyError = signal('');

  /** summary used by this component or service; */
  protected summary = signal<CountrySummary | null>(null);
  /** monthly Trend used by this component or service; */
  protected monthlyTrend = signal<MonthlyWeatherTrend[]>([]);
  /** pollutants used by this component or service; */
  protected pollutants = signal<PollutantAverage[]>([]);
  /** moon Phases used by this component or service; */
  protected moonPhases = signal<MoonPhaseDistributionResponse | null>(null);

  /** extremes used by this component or service; */
  protected extremes = signal<ExtremeWeatherResponse | null>(null);
  /** ranking used by this component or service; */
  protected ranking = signal<AirQualityRankingResponse | null>(null);
  /** review Stats used by this component or service; */
  protected reviewStats = signal<ReviewStatsResponse | null>(null);
  /** daylight used by this component or service; */
  protected daylight = signal<DaylightHoursEntry[]>([]);
  /** daylight Anomalies used by this component or service; */
  protected daylightAnomalies = signal<DaylightAnomaliesResponse | null>(null);

  /**
   * Runs ng on init data or state.
   */
  ngOnInit(): void {
    // The Country tab is user-driven (needs a country), so nothing to preload.
  }

  /**
   * Updates select tab data or state.
   * @param id The resource identifier.
   */
  protected selectTab(id: TabId): void {
    this.activeTab.set(id);

    if (this.loadedTabs.has(id)) {
      return;
    }
    this.loadedTabs.add(id);

    switch (id) {
      case 'extremes':
        this.loadExtremeWeather();
        break;
      case 'air':
        this.loadAirQualityRanking();
        break;
      case 'reviews':
        this.loadReviewStats();
        break;
      case 'daylight':
        this.loadDaylightHours();
        this.loadDaylightAnomalies();
        break;
    }
  }

  /**
   * Handles on tab keydown data or state.
   * @param event The UI event containing the updated value.
   * @param index The index value.
   */
  protected onTabKeydown(event: KeyboardEvent, index: number): void {
    /** Defines last for application use. */
const last = this.tabs.length - 1;
        /** Defines next for application use. */
let next: number;

    switch (event.key) {
      case 'ArrowRight':
        next = index === last ? 0 : index + 1;
        break;
      case 'ArrowLeft':
        next = index === 0 ? last : index - 1;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = last;
        break;
      default:
        return;
    }

    event.preventDefault();
    /** Defines tab for application use. */
const tab = this.tabs[next];
    this.selectTab(tab.id);
    queueMicrotask(() => document.getElementById('tab-' + tab.id)?.focus());
  }

  /**
   * Runs star indexes data or state.
   * @param rating The review rating.
   * @returns The result of the operation.
   */
  protected starIndexes(rating: number): number[] {
    /** Defines safe Rating for application use. */
const safeRating = Math.max(0, Math.min(5, Math.round(rating)));
    return Array.from({ length: safeRating }, (_, index) => index);
  }

  /**
   * Handles on country input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onCountryInput(event: Event): void {
    this.country = (event.target as HTMLInputElement).value;
  }

  /**
   * Retrieves load country analytics data or state.
   */
  protected loadCountryAnalytics(): void {
    /** Defines country for application use. */
const country = this.country.trim();

    if (!country) {
      this.countryError.set('Enter a country to load its analytics.');
      return;
    }

    this.countryLoading.set(true);
    this.countryError.set('');

    forkJoin({
      summary: this.api.getCountrySummary(country),
      trend: this.api.getMonthlyTrend(country),
      pollutants: this.api.getPollutantAverages(country),
      phases: this.api.getMoonPhaseDistribution(country),
    }).subscribe({
      next: (result) => {
        this.summary.set(result.summary[0] ?? null);
        this.monthlyTrend.set(result.trend.monthly_trend);
        this.pollutants.set(result.pollutants.pollutants);
        this.moonPhases.set(result.phases);
        this.countryLoading.set(false);
      },
      error: (error: unknown) => {
        this.countryError.set(this.errorMessage(error, 'Unable to load country analytics.'));
        this.countryLoading.set(false);
      },
    });
  }

  /**
   * Retrieves load extreme weather data or state.
   */
  protected loadExtremeWeather(): void {
    if (!Number.isInteger(this.extremeLimit) || Number(this.extremeLimit) < 1) {
      this.extremeError.set('Enter a positive whole number for the result limit.');
      return;
    }

    this.extremeLoading.set(true);
    this.extremeError.set('');

    this.api.getExtremeWeather({ limit: this.extremeLimit }).subscribe({
      next: (response) => {
        this.extremes.set(response);
        this.extremeLoading.set(false);
      },
      error: (error: unknown) => {
        this.extremeError.set(this.errorMessage(error, 'Unable to load extreme weather.'));
        this.extremeLoading.set(false);
      },
    });
  }

  /**
   * Retrieves load air quality ranking data or state.
   */
  protected loadAirQualityRanking(): void {
    /** Defines params for application use. */
const params: AirQualityRankingParams = {
      index: this.rankingIndex.trim() || undefined,
      order: this.rankingOrder,
    };

    this.rankingLoading.set(true);
    this.rankingError.set('');

    this.api.getAirQualityRanking(params).subscribe({
      next: (response) => {
        this.ranking.set(response);
        this.rankingLoading.set(false);
      },
      error: (error: unknown) => {
        this.rankingError.set(this.errorMessage(error, 'Unable to load air quality ranking.'));
        this.rankingLoading.set(false);
      },
    });
  }

  /**
   * Retrieves load review stats data or state.
   */
  protected loadReviewStats(): void {
    if (!Number.isInteger(this.minReviews) || this.minReviews < 0) {
      this.reviewError.set('Enter a valid non-negative whole number for minimum reviews.');
      return;
    }

    this.reviewLoading.set(true);
    this.reviewError.set('');

    this.api.getReviewStats(this.minReviews).subscribe({
      next: (response) => {
        this.reviewStats.set(response);
        this.reviewLoading.set(false);
      },
      error: (error: unknown) => {
        this.reviewError.set(this.errorMessage(error, 'Unable to load review statistics.'));
        this.reviewLoading.set(false);
      },
    });
  }

  /**
   * Retrieves load daylight hours data or state.
   */
  protected loadDaylightHours(): void {
    this.daylightLoading.set(true);
    this.daylightError.set('');

    this.api.getDaylightHours({ group_by: this.daylightGroup }).subscribe({
      next: (response) => {
        this.daylight.set(response.daylight_hours);
        this.daylightLoading.set(false);
      },
      error: (error: unknown) => {
        this.daylightError.set(this.errorMessage(error, 'Unable to load daylight hours.'));
        this.daylightLoading.set(false);
      },
    });
  }

  /**
   * Retrieves load daylight anomalies data or state.
   */
  protected loadDaylightAnomalies(): void {
    if (
      !Number.isInteger(this.anomalyPage) ||
      this.anomalyPage < 1 ||
      !Number.isInteger(this.anomalyPerPage) ||
      this.anomalyPerPage < 1
    ) {
      this.anomalyError.set('Page and results per page must be positive whole numbers.');
      return;
    }

    /** Defines params for application use. */
const params: DaylightAnomaliesParams = {
      page: this.anomalyPage,
      per_page: this.anomalyPerPage,
    };

    this.anomalyLoading.set(true);
    this.anomalyError.set('');

    this.api.getDaylightAnomalies(params).subscribe({
      next: (response) => {
        this.daylightAnomalies.set(response);
        this.anomalyLoading.set(false);
      },
      error: (error: unknown) => {
        this.anomalyError.set(this.errorMessage(error, 'Unable to load daylight anomalies.'));
        this.anomalyLoading.set(false);
      },
    });
  }

  /**
   * Handles previous anomaly page data or state.
   */
  protected previousAnomalyPage(): void {
    if (this.anomalyPage > 1) {
      this.anomalyPage--;
      this.loadDaylightAnomalies();
    }
  }

  /**
   * Handles next anomaly page data or state.
   */
  protected nextAnomalyPage(): void {
    /** Defines anomalies for application use. */
const anomalies = this.daylightAnomalies();

    if (anomalies && this.anomalyPage < anomalies.total_pages) {
      this.anomalyPage++;
      this.loadDaylightAnomalies();
    }
  }

  /**
   * Runs astronomical event time data or state.
   * @param record The record value.
   * @param eventName The event name value.
   * @returns The result of the operation.
   */
  protected astronomicalEventTime(record: WeatherRecord, eventName: 'sunrise' | 'sunset'): string {
    return (
      record.astronomical_events?.find((event) => event.event.toLowerCase() === eventName)?.time ??
      'Not available'
    );
  }

  /**
   * Runs error message data or state.
   * @param error The error value.
   * @param fallback The fallback value.
   * @returns The result of the operation.
   */
  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof HttpErrorResponse ? (error.error?.message ?? fallback) : fallback;
  }
}