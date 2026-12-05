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

@Component({
  selector: 'app-analytics',
  imports: [FormsModule, LocationSuggestions, MonthlyTrendChart, TemperatureColor],
  template: `
    <section aria-labelledby="analytics-title">
      <header class="page-heading">
        <p class="eyebrow">WEATHER ATLAS</p>
        <h1 id="analytics-title">Analytics</h1>
      </header>

      <section aria-labelledby="country-summary-title">
        <h2 id="country-summary-title">Country Summary</h2>

        <form (ngSubmit)="loadCountryAnalytics()">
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
          <button type="submit" [disabled]="countryLoading()">Load country analytics</button>
        </form>

        @if (countryLoading()) {
          <p role="status">Loading country analytics...</p>
        } @else if (countryError()) {
          <p role="alert">{{ countryError() }}</p>
        } @else if (summary(); as result) {
          <p>{{ result.country }} · {{ result.distinct_locations }} locations</p>

          <p>Average temperature: <app-temperature-color [temperature]="result.avg_temperature" /> (<app-temperature-color [temperature]="result.min_temperature" /> to <app-temperature-color [temperature]="result.max_temperature" />)</p>

          <p>
            Average humidity: {{ result.avg_humidity }}% · average wind:
            {{ result.avg_wind_speed }} km/h
          </p>

          <h3>Monthly trends</h3>
          @defer (on immediate) {
            <app-monthly-trend-chart [trends]="monthlyTrend()" />
          } @placeholder {
            <p role="status">Preparing monthly trends chart…</p>
          }

          <h3>Pollutant averages</h3>

          @if (pollutants().length) {
            <ul>
              @for (pollutant of pollutants(); track pollutant.pollutant) {
                <li>
                  {{ pollutant.pollutant }}: {{ pollutant.avg_value }} ({{
                    pollutant.readings
                  }}
                  readings)
                </li>
              }
            </ul>
          } @else {
            <p>No pollutant readings available for this country.</p>
          }

          @if (moonPhases(); as phases) {
            <h3>Moon and astronomical summary</h3>

            <p>Average moon illumination: {{ phases.avg_moon_illumination }}%</p>

            <p>
              Recorded event occurrences:
              {{ phases.astronomical_event_occurs['true'] }} occur,
              {{ phases.astronomical_event_occurs['false'] }} do not occur,
              {{ phases.astronomical_event_occurs['null'] }} unspecified
            </p>

            <ul>
              @for (phase of phases.phase_distribution; track phase.moon_phase) {
                <li>
                  {{ phase.moon_phase }}: {{ phase.count }} records, {{ phase.avg_illumination }}%
                  average illumination
                </li>
              }
            </ul>
          }
        } @else {
          <p>Choose a country to load country-specific analytics.</p>
        }
      </section>

      <section aria-labelledby="extreme-weather-title">
        <h2 id="extreme-weather-title">Extreme Weather</h2>

        <form (ngSubmit)="loadExtremeWeather()">
          <label for="extreme-limit"> Number of results per category </label>

          <input
            id="extreme-limit"
            name="extremeLimit"
            type="number"
            min="1"
            step="1"
            required
            [(ngModel)]="extremeLimit"
          />

          <button type="submit" [disabled]="extremeLoading()">Apply limit</button>
        </form>

        @if (extremeLoading()) {
          <p role="status">Loading extreme weather...</p>
        } @else if (extremeError()) {
          <p role="alert">{{ extremeError() }}</p>
        } @else if (extremes(); as data) {
          <h3>Hottest locations</h3>
          <ul>
            @for (record of data.hottest; track record.country + record.location_name) {
              <li>
                {{ record.location_name }}, {{ record.country }} ·
                <app-temperature-color [temperature]="record.temperature_celsius" />
              </li>
            }
          </ul>

          <h3>Coldest locations</h3>
          <ul>
            @for (record of data.coldest; track record.country + record.location_name) {
              <li>
                {{ record.location_name }}, {{ record.country }} ·
                <app-temperature-color [temperature]="record.temperature_celsius" />
              </li>
            }
          </ul>

          <h3>Windiest locations</h3>
          <ul>
            @for (record of data.windiest; track record.country + record.location_name) {
              <li>{{ record.location_name }}, {{ record.country }} · {{ record.wind_kph }} km/h</li>
            }
          </ul>

          <h3>Highest UV</h3>
          <ul>
            @for (record of data.highest_uv; track record.country + record.location_name) {
              <li>{{ record.location_name }}, {{ record.country }} · UV {{ record.uv_index }}</li>
            }
          </ul>
        } @else {
          <p>Load extreme weather results to view the rankings.</p>
        }
      </section>

      <section aria-labelledby="air-ranking-title">
        <h2 id="air-ranking-title">Air Quality Ranking</h2>

        <form (ngSubmit)="loadAirQualityRanking()">
          <label for="ranking-index">Air quality index</label>
          <input
            id="ranking-index"
            name="rankingIndex"
            type="text"
            placeholder="Optional index"
            maxlength="100"
            [(ngModel)]="rankingIndex"
          />

          <label for="ranking-order">Order</label>
          <select id="ranking-order" name="rankingOrder" [(ngModel)]="rankingOrder">
            <option value="desc">Highest average AQI first</option>
            <option value="asc">Lowest average AQI first</option>
          </select>

          <button type="submit" [disabled]="rankingLoading()">Apply filters</button>
        </form>

        @if (rankingLoading()) {
          <p role="status">Loading air quality ranking...</p>
        } @else if (rankingError()) {
          <p role="alert">{{ rankingError() }}</p>
        } @else if (ranking(); as data) {
          <p>
            Index: {{ data.index }} · ordered
            {{ data.order === 'desc' ? 'highest first' : 'lowest first' }}
          </p>

          @if (data.ranking.length) {
            <ol>
              @for (entry of data.ranking; track entry.country) {
                <li>
                  {{ entry.country }}: average index {{ entry.avg_aqi }} ({{
                    entry.readings
                  }}
                  readings)
                </li>
              }
            </ol>
          } @else {
            <p>No countries found for these filters.</p>
          }
        } @else {
          <p>No air-quality ranking data available.</p>
        }
      </section>

      <section aria-labelledby="review-stats-title">
        <h2 id="review-stats-title">Review Statistics</h2>

        <p>Filter locations by the minimum number of reviews they must have.</p>

        <form (ngSubmit)="loadReviewStats()">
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

          <button type="submit" [disabled]="reviewLoading()">Apply filter</button>
        </form>

        @if (reviewLoading()) {
          <p role="status">Loading review statistics...</p>
        } @else if (reviewError()) {
          <p role="alert">{{ reviewError() }}</p>
        } @else if (reviewStats(); as stats) {
          <p>Minimum reviews required: {{ stats.min_reviews }}</p>
          <p>Locations found: {{ stats.count }}</p>

          @if (stats.locations.length) {
            <ul>
              @for (location of stats.locations; track location.country + location.location_name) {
                <li>
                  <strong> {{ location.location_name }}, {{ location.country }} </strong>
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
                </li>
              }
            </ul>
          } @else {
            <p>No locations meet the minimum review requirement.</p>
          }
        } @else {
          <p>Load review statistics to view the results.</p>
        }
      </section>

      <section aria-labelledby="daylight-title">
        <h2 id="daylight-title">Daylight Hours</h2>

        <p>Choose how you want the daylight statistics grouped.</p>

        <form (ngSubmit)="loadDaylightHours()">
          <label for="daylight-group">Group results by</label>

          <select id="daylight-group" name="daylightGroup" [(ngModel)]="daylightGroup">
            <option value="country">Country</option>
            <option value="month">Month</option>
          </select>

          <button type="submit" [disabled]="daylightLoading()">Apply grouping</button>
        </form>

        @if (daylightLoading()) {
          <p role="status">Loading daylight hours...</p>
        } @else if (daylightError()) {
          <p role="alert">{{ daylightError() }}</p>
        } @else if (daylight().length) {
          <ul>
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
      </section>

      <section aria-labelledby="daylight-anomalies-title">
        <h2 id="daylight-anomalies-title">Daylight Anomalies</h2>

        <p>Weather records where the stored sunset time is earlier than the stored sunrise time.</p>

        <form (ngSubmit)="loadDaylightAnomalies()">
          <label for="anomaly-page">Page number</label>
          <input
            id="anomaly-page"
            name="anomalyPage"
            type="number"
            min="1"
            step="1"
            required
            [(ngModel)]="anomalyPage"
          />

          <label for="anomaly-per-page">Results per page</label>
          <input
            id="anomaly-per-page"
            name="anomalyPerPage"
            type="number"
            min="1"
            step="1"
            required
            [(ngModel)]="anomalyPerPage"
          />

          <button type="submit" [disabled]="anomalyLoading()">Load anomalies</button>
        </form>

        @if (anomalyLoading()) {
          <p role="status">Loading daylight anomalies...</p>
        } @else if (anomalyError()) {
          <p role="alert">{{ anomalyError() }}</p>
        } @else if (daylightAnomalies(); as anomalies) {
          <p>
            Page {{ anomalies.page }} of {{ anomalies.total_pages }} ·
            {{ anomalies.total_count }} records
          </p>

          @if (anomalies.data.length) {
            <ul>
              @for (record of anomalies.data; track record._id) {
                <li>
                  <strong> {{ record.location_name }}, {{ record.country }} </strong>
                  <p>Date: {{ record.last_updated }}</p>
                  <p>
                    Sunrise: {{ astronomicalEventTime(record, 'sunrise') }} · Sunset:
                    {{ astronomicalEventTime(record, 'sunset') }}
                  </p>
                </li>
              }
            </ul>
          } @else {
            <p>No daylight anomalies found on this page.</p>
          }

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
        } @else {
          <p>Load daylight anomalies to view the results.</p>
        }
      </section>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .page-heading {
      margin-bottom: 2rem;
    }

    .eyebrow {
      margin: 0 0 0.25rem;
      color: #536b87;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.08em;
    }

    section + section {
      margin-top: 1.5rem;
      padding: 1rem;
      border: 1px solid #d7e0ed;
      background: white;
    }

    form {
      display: grid;
      gap: 0.75rem;
      max-width: 32rem;
      margin-block: 1rem;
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
    select:focus-visible {
      outline: 3px solid #2563eb;
      outline-offset: 2px;
    }

    button:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }

    ul,
    ol {
      display: grid;
      gap: 0.5rem;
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
  private readonly api = inject(ApiService);

  protected country = '';
  protected extremeLimit = 10;
  protected minReviews = 0;

  protected rankingIndex = '';
  protected rankingOrder: SortOrder = 'desc';

  protected daylightGroup: 'country' | 'month' = 'country';

  protected anomalyPage = 1;
  protected anomalyPerPage = 10;

  protected countryLoading = signal(false);
  protected countryError = signal('');

  protected extremeLoading = signal(false);
  protected extremeError = signal('');

  protected rankingLoading = signal(false);
  protected rankingError = signal('');

  protected reviewLoading = signal(false);
  protected reviewError = signal('');

  protected daylightLoading = signal(false);
  protected daylightError = signal('');

  protected anomalyLoading = signal(false);
  protected anomalyError = signal('');

  protected summary = signal<CountrySummary | null>(null);
  protected monthlyTrend = signal<MonthlyWeatherTrend[]>([]);
  protected pollutants = signal<PollutantAverage[]>([]);
  protected moonPhases = signal<MoonPhaseDistributionResponse | null>(null);

  protected globalLoading = signal(true);
  protected globalError = signal('');

  protected extremes = signal<ExtremeWeatherResponse | null>(null);
  protected ranking = signal<AirQualityRankingResponse | null>(null);
  protected reviewStats = signal<ReviewStatsResponse | null>(null);
  protected daylight = signal<DaylightHoursEntry[]>([]);
  protected daylightAnomalies = signal<DaylightAnomaliesResponse | null>(null);

  protected starIndexes(rating: number): number[] {
    const safeRating = Math.max(0, Math.min(5, Math.round(rating)));
    return Array.from({ length: safeRating }, (_, index) => index);
  }

  ngOnInit(): void {
    forkJoin({
      ranking: this.api.getAirQualityRanking(),
    }).subscribe({
      next: (response) => {
        this.ranking.set(response.ranking);
        this.globalLoading.set(false);
      },
      error: (error: unknown) => {
        this.setGlobalError(error, 'Unable to load global analytics.');
      },
    });

    this.loadExtremeWeather();
    this.loadReviewStats();
    this.loadDaylightHours();
    this.loadDaylightAnomalies();
  }

  protected onCountryInput(event: Event): void {
    this.country = (event.target as HTMLInputElement).value;
  }

  protected loadCountryAnalytics(): void {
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

  protected loadAirQualityRanking(): void {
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

  protected loadDaylightHours(): void {
    this.daylightLoading.set(true);
    this.daylightError.set('');

    this.api
      .getDaylightHours({
        group_by: this.daylightGroup,
      })
      .subscribe({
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

  protected previousAnomalyPage(): void {
    if (this.anomalyPage > 1) {
      this.anomalyPage--;
      this.loadDaylightAnomalies();
    }
  }

  protected nextAnomalyPage(): void {
    const anomalies = this.daylightAnomalies();

    if (anomalies && this.anomalyPage < anomalies.total_pages) {
      this.anomalyPage++;
      this.loadDaylightAnomalies();
    }
  }

  protected astronomicalEventTime(record: WeatherRecord, eventName: 'sunrise' | 'sunset'): string {
    return (
      record.astronomical_events?.find((event) => event.event.toLowerCase() === eventName)?.time ??
      'Not available'
    );
  }

  private setGlobalError(error: unknown, fallback: string): void {
    this.globalError.set(this.errorMessage(error, fallback));
    this.globalLoading.set(false);
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof HttpErrorResponse ? (error.error?.message ?? fallback) : fallback;
  }
}
