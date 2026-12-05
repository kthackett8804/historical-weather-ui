import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AdminOnlyDirective } from '../../components/admin-only/admin-only.directive';
import type { AirQualityReading, UpdateAirQualityReadingRequest } from '../../models';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-air-quality',
  imports: [AdminOnlyDirective, FormsModule],
  template: `
    <section aria-labelledby="air-quality-title">
      <h1 id="air-quality-title">Air Quality</h1>

      @if (loading()) {
        <p role="status">Loading air-quality readings...</p>
      } @else if (error()) {
        <p role="alert">{{ error() }}</p>
      } @else if (readings().length) {
        <ul aria-label="Air-quality readings">
          @for (reading of readings(); track reading._id) {
            <li>
              <strong>{{ reading.name }}</strong>
              · {{ reading.type }} · {{ reading.value }}

              <div class="buttons">
                <button
                  type="button"
                  (click)="viewReading(reading._id)"
                  [disabled]="loadingReadingId() === reading._id"
                >
                  {{ loadingReadingId() === reading._id ? 'Loading...' : 'View Details' }}
                </button>

                <button
                  type="button"
                  (click)="startEdit(reading)"
                  [disabled]="updating() || deletingReadingId() === reading._id"
                >
                  Edit
                </button>

                <ng-container *appAdminOnly>
                  <button
                    type="button"
                    (click)="deleteReading(reading)"
                    [disabled]="deletingReadingId() === reading._id || updating()"
                  >
                    {{ deletingReadingId() === reading._id ? 'Deleting...' : 'Delete' }}
                  </button>
                </ng-container>
              </div>
            </li>
          }
        </ul>
      } @else {
        <p role="status">No air-quality readings are available for this weather record.</p>
      }

      @if (selectedReading()) {
        <section aria-labelledby="reading-details-title">
          <h2 id="reading-details-title">Air-quality Reading Details</h2>

          <p><strong>ID:</strong> {{ selectedReading()?._id }}</p>
          <p><strong>Name:</strong> {{ selectedReading()?.name }}</p>
          <p><strong>Type:</strong> {{ selectedReading()?.type }}</p>
          <p><strong>Value:</strong> {{ selectedReading()?.value }}</p>

          <button type="button" (click)="closeDetails()">Close Details</button>
        </section>
      }

      @if (readingDetailsLoading()) {
        <p role="status">Loading reading details...</p>
      }

      @if (readingDetailsError()) {
        <p role="alert">{{ readingDetailsError() }}</p>
      }

      @if (editingReadingId()) {
        <section aria-labelledby="edit-reading-title">
          <h2 id="edit-reading-title">Edit Air-quality Reading</h2>

          <form (ngSubmit)="updateReading()">
            <label for="edit-type">Reading type</label>
            <select id="edit-type" name="editType" [(ngModel)]="editType" required>
              <option value="pollutant">Pollutant</option>
              <option value="index">Index</option>
            </select>

            <label for="edit-name">Name</label>
            <input id="edit-name" name="editName" type="text" [(ngModel)]="editName" required maxlength="100" />

            <label for="edit-value">Value</label>
            <input
              id="edit-value"
              name="editValue"
              type="number"
              min="0"
              step="any"
              [(ngModel)]="editValue"
              required
            />

            <div class="buttons">
              <button type="submit" [disabled]="updating()">
                {{ updating() ? 'Saving...' : 'Save Changes' }}
              </button>
              <button type="button" (click)="cancelEdit()">Cancel</button>
            </div>

            <p role="status">{{ editFeedback() }}</p>
          </form>
        </section>
      }

      @if (weatherId) {
        <section aria-labelledby="reading-form-title">
          <h2 id="reading-form-title">Add an air-quality reading</h2>

          <form (ngSubmit)="submitReading()">
            <label for="reading-type">Reading type</label>
            <select
              id="reading-type"
              name="type"
              [ngModel]="type"
              (change)="onTypeChange($event)"
              required
            >
              <option value="">Select a type</option>
              <option value="pollutant">Pollutant</option>
              <option value="index">Index</option>
            </select>

            <label for="reading-name">Name</label>
            <input
              id="reading-name"
              name="name"
              type="text"
              maxlength="100"
              [ngModel]="name"
              (input)="onNameInput($event)"
              required
            />

            <label for="reading-value">Value</label>
            <input
              id="reading-value"
              name="value"
              type="number"
              min="0"
              step="any"
              [ngModel]="value"
              (input)="onValueInput($event)"
              required
            />

            <button type="submit" [disabled]="saving()">
              {{ saving() ? 'Saving...' : 'Save Reading' }}
            </button>

            <p class="form-feedback" role="status" aria-live="polite">
              {{ feedback() }}
            </p>
          </form>
        </section>
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    ul {
      display: grid;
      gap: 0.75rem;
      padding: 0;
      list-style: none;
    }

    li {
      display: grid;
      gap: 0.75rem;
      padding: 0.75rem;
      border: 1px solid #d7e0ed;
      background: white;
    }

    form {
      display: grid;
      gap: 0.75rem;
      max-width: 32rem;
      margin-block: 1.5rem;
    }

    input,
    select,
    button {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      font: inherit;
    }

    .buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .form-feedback {
      margin: 0;
    }
  `,
})
export class AirQuality implements OnInit {
  private readonly api = inject(ApiService);

  protected readonly weatherId = inject(ActivatedRoute).snapshot.paramMap.get('id');

  protected readings = signal<AirQualityReading[]>([]);
  protected selectedReading = signal<AirQualityReading | null>(null);

  protected loading = signal(false);
  protected saving = signal(false);
  protected updating = signal(false);

  protected loadingReadingId = signal<string | null>(null);
  protected deletingReadingId = signal<string | null>(null);

  protected readingDetailsLoading = signal(false);
  protected readingDetailsError = signal('');

  protected error = signal('');

  protected type: '' | 'pollutant' | 'index' = '';
  protected name = '';
  protected value = '';
  protected feedback = signal('');

  protected editingReadingId = signal<string | null>(null);
  protected editType: 'pollutant' | 'index' = 'pollutant';
  protected editName = '';
  protected editValue = '';
  protected editFeedback = signal('');

  ngOnInit(): void {
    if (!this.weatherId) {
      this.error.set('Select a weather record to see its air-quality readings.');
      return;
    }

    this.loadReadings();
  }

  // GET all air-quality readings
  private loadReadings(): void {
    if (!this.weatherId) return;

    this.loading.set(true);
    this.error.set('');

    this.api.getAirQualityReadings(this.weatherId).subscribe({
      next: (response) => {
        this.readings.set(response.air_quality_readings);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(this.errorMessage(error, 'Unable to load air-quality readings.'));
        this.loading.set(false);
      },
    });
  }

  // GET individual air-quality reading
  protected viewReading(readingId: string): void {
    if (!this.weatherId) return;

    this.loadingReadingId.set(readingId);
    this.readingDetailsLoading.set(true);
    this.readingDetailsError.set('');
    this.selectedReading.set(null);

    this.api.getAirQualityReading(this.weatherId, readingId).subscribe({
      next: (response) => {
        this.selectedReading.set(response.air_quality_reading);
        this.loadingReadingId.set(null);
        this.readingDetailsLoading.set(false);
      },
      error: (error: unknown) => {
        this.readingDetailsError.set(this.errorMessage(error, 'Unable to load this reading.'));
        this.loadingReadingId.set(null);
        this.readingDetailsLoading.set(false);
      },
    });
  }

  protected closeDetails(): void {
    this.selectedReading.set(null);
    this.readingDetailsError.set('');
  }

  // Start editing
  protected startEdit(reading: AirQualityReading): void {
    this.editingReadingId.set(reading._id);
    this.editType = reading.type;
    this.editName = reading.name;
    this.editValue = String(reading.value);
    this.editFeedback.set('');
  }

  protected cancelEdit(): void {
    this.editingReadingId.set(null);
    this.editType = 'pollutant';
    this.editName = '';
    this.editValue = '';
    this.editFeedback.set('');
  }

  // PATCH update air-quality reading
  protected updateReading(): void {
    const readingId = this.editingReadingId();
    const readingValue = Number(this.editValue);

    if (
      !this.weatherId ||
      !readingId ||
      !this.editName.trim() ||
      !this.editValue ||
      !Number.isFinite(readingValue) ||
      readingValue < 0
    ) {
      this.editFeedback.set('Enter a valid type, name, and non-negative value.');
      return;
    }

    const updatedType = this.editType;
    const updatedName = this.editName.trim();
    const updatedValue = readingValue;

    const request: UpdateAirQualityReadingRequest = {
      type: updatedType,
      name: updatedName,
      value: updatedValue,
    };

    this.updating.set(true);
    this.editFeedback.set('');

    this.api.updateAirQualityReading(this.weatherId, readingId, request).subscribe({
      next: () => {
        this.readings.update((readings) =>
          readings.map((reading) =>
            reading._id === readingId
              ? {
                  ...reading,
                  type: updatedType,
                  name: updatedName,
                  value: updatedValue,
                }
              : reading,
          ),
        );

        const currentSelected = this.selectedReading();

        if (currentSelected?._id === readingId) {
          this.selectedReading.set({
            ...currentSelected,
            type: updatedType,
            name: updatedName,
            value: updatedValue,
          });
        }

        this.updating.set(false);
        this.cancelEdit();
        this.feedback.set('Air-quality reading updated successfully.');
      },
      error: (error: unknown) => {
        this.editFeedback.set(this.errorMessage(error, 'Unable to update this reading.'));
        this.updating.set(false);
      },
    });
  }

  // DELETE air-quality reading
  protected deleteReading(reading: AirQualityReading): void {
    if (!this.weatherId) return;

    const confirmed = confirm('Are you sure you want to delete this air-quality reading?');

    if (!confirmed) return;

    this.deletingReadingId.set(reading._id);
    this.feedback.set('');

    this.api.deleteAirQualityReading(this.weatherId, reading._id).subscribe({
      next: () => {
        this.readings.update((readings) => readings.filter((item) => item._id !== reading._id));

        if (this.selectedReading()?._id === reading._id) {
          this.selectedReading.set(null);
        }

        if (this.editingReadingId() === reading._id) {
          this.cancelEdit();
        }

        this.deletingReadingId.set(null);
        this.feedback.set('Air-quality reading deleted successfully.');
      },
      error: (error: unknown) => {
        this.feedback.set(this.errorMessage(error, 'Unable to delete this reading.'));
        this.deletingReadingId.set(null);
      },
    });
  }

  protected onTypeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.type = value === 'pollutant' || value === 'index' ? value : '';
  }

  protected onNameInput(event: Event): void {
    this.name = (event.target as HTMLInputElement).value;
  }

  protected onValueInput(event: Event): void {
    this.value = (event.target as HTMLInputElement).value;
  }

  // POST create air-quality reading
  protected submitReading(): void {
    const readingValue = Number(this.value);

    if (
      !this.weatherId ||
      !this.type ||
      !this.name.trim() ||
      !this.value ||
      !Number.isFinite(readingValue) ||
      readingValue < 0
    ) {
      this.feedback.set('Enter a type, name, and valid non-negative value to continue.');
      return;
    }

    this.saving.set(true);
    this.feedback.set('');

    this.api
      .createAirQualityReading(this.weatherId, {
        type: this.type,
        name: this.name.trim(),
        value: readingValue,
      })
      .subscribe({
        next: (response) => {
          this.readings.update((readings) => [...readings, response.air_quality_reading]);

          this.feedback.set('Reading saved.');
          this.saving.set(false);

          this.type = '';
          this.name = '';
          this.value = '';
        },
        error: (error: unknown) => {
          this.feedback.set(this.errorMessage(error, 'Unable to save this reading.'));
          this.saving.set(false);
        },
      });
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof HttpErrorResponse ? (error.error?.message ?? fallback) : fallback;
  }
}
