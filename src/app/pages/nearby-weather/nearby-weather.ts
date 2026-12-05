import { HttpErrorResponse } from '@angular/common/http';
import {
  AfterViewInit,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  inject,
  NgZone,
  OnDestroy,
  signal,
  ViewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TemperatureColor } from '../../components/temperature-color/temperature-color';
import type { WeatherRecord } from '../../models';
import { ApiService } from '../../services/api.service';

type MapClickEvent = {
  latLng?: { lat(): number; lng(): number } | null;
};

type GoogleMap = {
  addListener(
    eventName: 'click',
    callback: (event: MapClickEvent) => void,
  ): { remove(): void };
};

const DEFAULT_MAP_CENTER = '38.7946,-106.5348';

@Component({
  selector: 'app-nearby-weather',
  imports: [RouterLink, TemperatureColor],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <section class="page" aria-labelledby="nearby-title">
      <header class="page-header">
        <div>
          <p class="eyebrow">WEATHER ATLAS</p>
          <h1 id="nearby-title">Nearby Weather</h1>
          <p>Find weather observations around a place or set of coordinates.</p>
        </div>

        <a class="back-link" routerLink="/weather">Back to Weather Explorer</a>
      </header>

      <div class="search-layout">
        <div class="map-card">
          <p class="map-caption">Choose a point on the map</p>
          <gmp-map
            #mapElement
            [attr.center]="mapCenter()"
            zoom="4"
            map-id="DEMO_MAP_ID"
          ></gmp-map>
        </div>

        <form class="search-form" aria-label="Nearby weather search" (submit)="findNearby($event)">
          <div class="search-heading">
            <h2>Search around a location</h2>
            <p>Click the map, use your location, or enter coordinates.</p>
          </div>

          <div class="coordinate-fields">
            <label for="latitude">
              Latitude
              <input
                id="latitude"
                type="number"
                min="-90"
                max="90"
                step="any"
                required
                [value]="latitude()"
                (input)="onLatitudeInput($event)"
              />
            </label>

            <label for="longitude">
              Longitude
              <input
                id="longitude"
                type="number"
                min="-180"
                max="180"
                step="any"
                required
                [value]="longitude()"
                (input)="onLongitudeInput($event)"
              />
            </label>
          </div>

          <button
            id="use-location"
            class="secondary-button"
            type="button"
            (click)="useMyLocation()"
            [disabled]="loading() || locating()"
          >
            {{ locating() ? 'Getting location...' : 'Use my current location' }}
          </button>

          <label for="distance">
            Maximum distance (km)
            <input
              id="distance"
              type="number"
              min="0.1"
              step="any"
              required
              [value]="distance"
              (input)="onDistanceInput($event)"
            />
          </label>

          <button class="primary-button" type="submit" [disabled]="loading() || locating()">
            {{ loading() ? 'Searching...' : 'Find nearby weather' }}
          </button>
        </form>
      </div>

      <p class="status" [class.status-error]="error()" [attr.role]="error() ? 'alert' : 'status'" aria-live="polite">
        @if (loading()) {
          Finding nearby weather...
        } @else if (locating()) {
          Getting your location...
        } @else if (error()) {
          {{ error() }}
        } @else if (hasSearched()) {
          {{ records().length }} nearby weather record{{ records().length === 1 ? '' : 's' }} found.
        } @else {
          Enter coordinates and a distance to search.
        }
      </p>

      @if (records().length) {
        <ul class="results" aria-label="Nearby weather results">
          @for (record of records(); track record._id) {
            <li class="result-card">
              <a [routerLink]="['/weather', record._id]">
                <h2>{{ record.location_name }}</h2>
                <p class="result-country">{{ record.country }}</p>
                <div class="result-meta">
                  <app-temperature-color [temperature]="record.temperature_celsius" />
                  <span>{{ record.distance_km }} km away</span>
                </div>
                <span class="result-link-label">View details <span aria-hidden="true">→</span></span>
              </a>
            </li>
          }
        </ul>
      } @else if (hasSearched() && !loading() && !error()) {
        <p class="empty-state">No nearby weather records found.</p>
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .page {
      width: min(100% - 2rem, 72rem);
      margin: 0 auto;
      padding-block: 1.5rem 3rem;
    }

    .page-header {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 1rem;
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
    h2 {
      margin: 0;
      color: #172b46;
    }

    .page-header p {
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
      white-space: nowrap;
    }

    .back-link:hover {
      background: #f2f6fb;
    }

    .search-layout {
      display: grid;
      grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
      align-items: start;
      gap: 1rem;
    }

    .map-card,
    .search-form {
      overflow: hidden;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: #fff;
    }

    .map-card {
      min-width: 0;
    }

    .map-caption {
      margin: 0;
      padding: 0.75rem 1rem;
      color: #536b87;
      font-size: 0.875rem;
      font-weight: 700;
    }

    gmp-map {
      display: block;
      width: 100%;
      height: 220px;
    }

    .status {
      margin: 1rem 0;
      color: #536b87;
      font-size: 0.875rem;
    }

    .status-error {
      color: #a32121;
    }

    .search-form {
      display: grid;
      gap: 0.875rem;
      min-width: 0;
      padding: 1.25rem;
    }

    .search-heading h2 {
      font-size: 1.125rem;
    }

    .search-heading p {
      margin: 0.4rem 0 0;
      color: #536b87;
      font-size: 0.875rem;
    }

    .coordinate-fields {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem;
    }

    label {
      display: grid;
      gap: 0.4rem;
      color: #172b46;
      font-size: 0.875rem;
      font-weight: 700;
    }

    input,
    button {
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

    .primary-button,
    .secondary-button {
      min-height: 2.75rem;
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
    a:focus-visible {
      outline: 3px solid #1d67c8;
      outline-offset: 2px;
    }

    .results {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
      gap: 0.75rem;
      padding: 0;
      list-style: none;
    }

    .result-card {
      overflow: hidden;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: #fff;
    }

    .result-card a {
      display: block;
      height: 100%;
      padding: 1rem;
      color: inherit;
      text-decoration: none;
    }

    .result-card h2 {
      margin: 0;
      font-size: 1.125rem;
    }

    .result-country {
      margin: 0.25rem 0 0;
      color: #536b87;
    }

    .result-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0.5rem;
      margin-top: 0.75rem;
    }

    .result-meta span {
      color: #536b87;
      font-size: 0.875rem;
    }

    .result-link-label {
      display: inline-block;
      margin-top: 1rem;
      color: #1d67c8;
      font-size: 0.875rem;
      font-weight: 700;
    }

    .empty-state {
      margin: 0;
      padding: 1rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      color: #536b87;
      background: white;
    }

    @media (max-width: 52rem) {
      .search-layout {
        grid-template-columns: 1fr;
      }

      .map-card,
      .search-form {
        width: 100%;
      }
    }

    @media (max-width: 36rem) {
      .page-header {
        align-items: flex-start;
        flex-direction: column;
      }

      .coordinate-fields {
        grid-template-columns: 1fr;
      }

      .search-form {
        padding: 1rem;
      }
    }
  `,
})
export class NearbyWeather implements AfterViewInit, OnDestroy {
  @ViewChild('mapElement') private mapElement!: ElementRef<HTMLElement>;

  private readonly api = inject(ApiService);
  private readonly zone = inject(NgZone);
  private mapClickListener?: { remove(): void };
  private mapInitTimer?: number;
  private destroyed = false;

  protected latitude = signal('');
  protected longitude = signal('');
  protected distance = '';
  protected records = signal<Array<WeatherRecord & { distance_km: number }>>([]);
  protected loading = signal(false);
  protected locating = signal(false);
  protected hasSearched = signal(false);
  protected error = signal('');

  ngAfterViewInit(): void {
    const element = this.mapElement.nativeElement as HTMLElement & {
      innerMap?: GoogleMap;
    };

    void customElements.whenDefined('gmp-map').then(() => {
      let attempts = 0;

      const attachClickListener = (): void => {
        if (this.destroyed) return;

        const map = element.innerMap;
        if (map) {
          this.mapClickListener = map.addListener('click', ({ latLng }) => {
            if (!latLng) return;

            this.zone.run(() => {
              this.latitude.set(latLng.lat().toFixed(6));
              this.longitude.set(latLng.lng().toFixed(6));
            });
          });
          return;
        }

        if (++attempts < 100) {
          this.mapInitTimer = window.setTimeout(attachClickListener, 100);
        } else {
          this.zone.run(() => {
            this.error.set('The map is unavailable. Check that the Maps API loaded correctly.');
          });
        }
      };

      attachClickListener();
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.mapInitTimer !== undefined) {
      window.clearTimeout(this.mapInitTimer);
    }
    this.mapClickListener?.remove();
  }

  protected onLatitudeInput(event: Event): void {
    this.latitude.set((event.target as HTMLInputElement).value);
  }

  protected onLongitudeInput(event: Event): void {
    this.longitude.set((event.target as HTMLInputElement).value);
  }

  protected onDistanceInput(event: Event): void {
    this.distance = (event.target as HTMLInputElement).value;
  }

  protected mapCenter(): string {
    const latitude = Number(this.latitude());
    const longitude = Number(this.longitude());
    if (
      !this.latitude() ||
      !this.longitude() ||
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      return DEFAULT_MAP_CENTER;
    }

    return `${this.latitude()},${this.longitude()}`;
  }

  protected useMyLocation(): void {
    if (!navigator.geolocation) {
      this.error.set('Location is not supported by this browser.');
      return;
    }

    this.error.set('');
    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.latitude.set(position.coords.latitude.toString());
        this.longitude.set(position.coords.longitude.toString());
        this.locating.set(false);
      },
      (locationError) => {
        const messages: Record<number, string> = {
          1: 'Location access was denied. Allow location access in your browser settings and try again.',
          2: 'Your location is currently unavailable. Try again.',
          3: 'Finding your location timed out. Try again.',
        };
        this.error.set(
          messages[locationError.code] ?? 'Unable to get your location. Try again.',
        );
        this.locating.set(false);
      },
      { timeout: 10_000 },
    );
  }

  protected findNearby(event: Event): void {
    event.preventDefault();

    const latitudeValue = this.latitude();
    const longitudeValue = this.longitude();
    const latitude = Number(latitudeValue);
    const longitude = Number(longitudeValue);
    const maxDistanceKm = Number(this.distance);

    if (
      !latitudeValue ||
      !longitudeValue ||
      !this.distance ||
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180 ||
      !Number.isFinite(maxDistanceKm) ||
      maxDistanceKm < 0.1
    ) {
      this.error.set('Enter valid coordinates and a positive maximum distance.');
      return;
    }

    this.loading.set(true);
    this.hasSearched.set(true);
    this.error.set('');

    this.api
      .getNearbyWeather({
        latitude,
        longitude,
        max_distance_km: maxDistanceKm,
      })
      .subscribe({
        next: (response) => {
          this.records.set(response.weather_records);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(
            error instanceof HttpErrorResponse
              ? error.error?.message ?? 'Unable to find nearby weather.'
              : 'Unable to find nearby weather.',
          );
          this.loading.set(false);
        },
      });
  }
}