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
          <h1 id="nearby-title">Nearby Weather</h1>
          <p>Choose a point on the map or enter coordinates to find nearby weather.</p>
        </div>

        <button class="back-button" type="button" routerLink="/weather">
          Go back to Weather Explorer
        </button>
      </header>

      <div class="map-card">
        <p class="map-caption">Click the map to set your coordinates</p>
        <gmp-map
          #mapElement
          [attr.center]="mapCenter()"
          zoom="4"
          map-id="DEMO_MAP_ID"
        ></gmp-map>
      </div>

      <p class="status" role="status" aria-live="polite">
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

      <form class="search-form" aria-label="Nearby weather search" (submit)="findNearby($event)">
        <div class="coordinate-fields">
          <label>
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

          <label>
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
          class="location-button"
          type="button"
          (click)="useMyLocation()"
          [disabled]="loading() || locating()"
        >
          {{ locating() ? 'Getting location...' : 'Use my current location' }}
        </button>

        <label>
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

        <button class="submit-button" type="submit" [disabled]="loading() || locating()">
          Find nearby weather
        </button>
      </form>

      @if (records().length) {
        <ul class="results">
          @for (record of records(); track record._id) {
            <li class="result-card">
              <a [routerLink]="['/weather', record._id]">
                <h2>{{ record.location_name }}, {{ record.country }}</h2>
                <p>
                  <app-temperature-color [temperature]="record.temperature_celsius" />
                  · {{ record.distance_km }} km away
                </p>
              </a>
            </li>
          }
        </ul>
      } @else if (hasSearched() && !loading() && !error()) {
        <p>No nearby weather records found.</p>
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .page {
      width: min(100% - 2rem, 62rem);
      margin: 0 auto;
      padding-block: 1.5rem 3rem;
    }

    .page-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1.25rem;
    }

    h1,
    .page-header p {
      margin: 0;
    }

    .page-header p {
      margin-top: 0.4rem;
      color: #64748b;
    }

    .map-card {
      width: min(100%, 36rem);
      overflow: hidden;
      border: 1px solid #d7e0ed;
      border-radius: 0.875rem;
      background: #fff;
      box-shadow: 0 4px 14px rgb(25 45 75 / 10%);
    }

    .map-caption {
      margin: 0;
      padding: 0.75rem 1rem;
      color: #334155;
      font-size: 0.9rem;
      font-weight: 600;
    }

    gmp-map {
      display: block;
      width: 100%;
      height: 220px;
    }

    .status {
      min-height: 1.5rem;
      margin-block: 1rem;
      color: #475569;
    }

    .search-form {
      display: grid;
      gap: 1rem;
      max-width: 36rem;
      padding: 1.25rem;
      border: 1px solid #e2e8f0;
      border-radius: 0.875rem;
      background: #f8fafc;
    }

    .coordinate-fields {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
    }

    label {
      display: grid;
      gap: 0.4rem;
      color: #334155;
      font-size: 0.9rem;
      font-weight: 600;
    }

    input,
    button {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      border: 1px solid #cbd5e1;
      border-radius: 0.5rem;
      font: inherit;
    }

    button {
      cursor: pointer;
      font-weight: 600;
    }

    button:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }

    .back-button,
    .location-button {
      color: #1e3a8a;
      background: #fff;
    }

    .submit-button {
      border-color: #1d4ed8;
      color: #fff;
      background: #1d4ed8;
    }

    .results {
      display: grid;
      gap: 0.75rem;
      max-width: 36rem;
      padding: 0;
      list-style: none;
    }

    .result-card {
      overflow: hidden;
      border: 1px solid #d7e0ed;
      border-radius: 0.75rem;
      background: #fff;
    }

    .result-card a {
      display: block;
      padding: 1rem;
      color: inherit;
      text-decoration: none;
    }

    .result-card h2,
    .result-card p {
      margin: 0;
    }

    .result-card p {
      margin-top: 0.4rem;
      color: #64748b;
    }

    @media (max-width: 600px) {
      .page-header {
        align-items: flex-start;
        flex-direction: column;
      }

      .coordinate-fields {
        grid-template-columns: 1fr;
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