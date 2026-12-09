import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';
import { ApiService } from './api.service';

/** Maximum number of weather records loaded to build location suggestions. */
const SUGGESTION_LIMIT = 20;

/** Contract for location Option values. */
export interface LocationOption {
  /** name used by this API model; */
  name: string;
  /** country used by this API model; */
  country: string;
}

/** Contract for location Options values. */
export interface LocationOptions {
  /** countries used by this API model; */
  countries: string[];
  /** locations used by this API model; */
  locations: LocationOption[];
}

/** Angular class that implements location Options Service behavior. */
@Injectable({ providedIn: 'root' })
export class LocationOptionsService {
  /** api used by this component or service; */
  private readonly api = inject(ApiService);
  /** options$ used by this component or service; */
  private readonly options$: Observable<LocationOptions> = this.loadOptions().pipe(
    shareReplay({ bufferSize: 1, refCount: false }),
  );

  /**
   * Retrieves get options data or state.
   * @returns The result of the operation.
   */
  getOptions(): Observable<LocationOptions> {
    return this.options$;
  }

  /**
   * Retrieves load options data or state.
   * @returns The result of the operation.
   */
  private loadOptions(): Observable<LocationOptions> {
    return this.api.getWeatherRecords({ page: 1, per_page: SUGGESTION_LIMIT }).pipe(
      map(({ data }) => {
              /** Defines countries for application use. */
  const countries = new Set<string>();
              /** Defines locations for application use. */
  const locations = new Map<string, LocationOption>();

        for (const record of data.slice(0, SUGGESTION_LIMIT)) {
                /** Defines country for application use. */
    const country = typeof record.country === 'string' ? record.country.trim() : '';
                /** Defines name for application use. */
    const name = typeof record.location_name === 'string' ? record.location_name.trim() : '';
          if (country) countries.add(country);
          if (country && name) locations.set(`${name}\u0000${country}`, { name, country });
        }

        return {
          countries: [...countries].sort((a, b) => a.localeCompare(b)),
          locations: [...locations.values()].sort(
            (a, b) => a.name.localeCompare(b.name) || a.country.localeCompare(b.country),
          ),
        };
      }),
    );
  }
}
