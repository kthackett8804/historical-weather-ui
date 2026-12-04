import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';
import { ApiService } from './api.service';

const SUGGESTION_LIMIT = 20;

export interface LocationOption {
  name: string;
  country: string;
}

export interface LocationOptions {
  countries: string[];
  locations: LocationOption[];
}

@Injectable({ providedIn: 'root' })
export class LocationOptionsService {
  private readonly api = inject(ApiService);
  private readonly options$: Observable<LocationOptions> = this.loadOptions().pipe(
    shareReplay({ bufferSize: 1, refCount: false }),
  );

  getOptions(): Observable<LocationOptions> {
    return this.options$;
  }

  private loadOptions(): Observable<LocationOptions> {
    return this.api.getWeatherRecords({ page: 1, per_page: SUGGESTION_LIMIT }).pipe(
      map(({ data }) => {
        const countries = new Set<string>();
        const locations = new Map<string, LocationOption>();

        for (const record of data.slice(0, SUGGESTION_LIMIT)) {
          const country = typeof record.country === 'string' ? record.country.trim() : '';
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
