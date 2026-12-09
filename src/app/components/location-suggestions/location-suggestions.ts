import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { LocationOptions } from '../../services/location-options.service';
import { LocationOptionsService } from '../../services/location-options.service';

/** Angular class that implements location Suggestions behavior. */
@Component({
  selector: 'app-location-suggestions',
  template: `
    @if (loading()) {
      <p role="status">Loading country and city suggestions...</p>
    } @else if (error()) {
      <p role="alert">{{ error() }}</p>
    }

    @if (options(); as suggestions) {
      <datalist id="weather-country-options">
        @for (country of suggestions.countries; track country) {
          <option [value]="country"></option>
        }
      </datalist>
      <datalist id="weather-city-options">
        @for (location of suggestions.locations; track location.name + location.country) {
          <option
            [value]="location.name"
            [label]="location.name + ', ' + location.country"
          ></option>
        }
      </datalist>
    }
  `,
  styles: `
    :host {
      display: block;
    }
  `,
})
export class LocationSuggestions {
  /** destroy Ref used by this component or service; */
  private readonly destroyRef = inject(DestroyRef);
  /** location Options used by this component or service; */
  private readonly locationOptions = inject(LocationOptionsService);
  /** options used by this component or service; */
  protected readonly options = signal<LocationOptions | null>(null);
  /** loading used by this component or service; */
  protected readonly loading = signal(false);
  /** error used by this component or service; */
  protected readonly error = signal('');

  /**
   * Retrieves load data or state.
   */
  load(): void {
    if (this.options() || this.loading()) return;

    this.error.set('');
    this.loading.set(true);
    this.locationOptions
      .getOptions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (options) => {
          this.options.set(options);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Unable to load location suggestions.');
          this.loading.set(false);
        },
      });
  }
}
