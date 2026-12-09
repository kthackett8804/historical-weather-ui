import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminOnlyDirective } from '../../components/admin-only/admin-only.directive';
import type { AirQualityReading, UpdateAirQualityReadingRequest } from '../../models';
import { ApiService } from '../../services/api.service';

/** Angular class that implements air Quality behavior. */
@Component({
  selector: 'app-air-quality',
  imports: [AdminOnlyDirective, FormsModule, RouterLink],
  template: `
    <section aria-labelledby="air-quality-title">
      @if (weatherId) {
        <a class="back" [routerLink]="['/weather', weatherId]">← Back to weather record</a>
      }

      <header class="page-heading">
        <h1 id="air-quality-title">Air Quality</h1>

        @if (weatherId) {
          <button
            type="button"
            class="primary"
            [attr.aria-expanded]="showAddForm()"
            aria-controls="add-reading-panel"
            (click)="toggleAddForm()"
          >
            {{ showAddForm() ? 'Close' : 'Add reading' }}
          </button>
        }
      </header>

      @if (feedback()) {
        <p class="notice" role="status" aria-live="polite">{{ feedback() }}</p>
      }

      @if (weatherId && showAddForm()) {
        <section id="add-reading-panel" class="panel" aria-labelledby="reading-form-title">
          <h2 id="reading-form-title">Add an air-quality reading</h2>

          <form class="inline-form" (ngSubmit)="submitReading()">
            <div class="field">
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
            </div>

            <div class="field">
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
            </div>

            <div class="field">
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
            </div>

            <button type="submit" class="primary" [disabled]="saving()">
              {{ saving() ? 'Saving...' : 'Save Reading' }}
            </button>
          </form>
        </section>
      }

      @if (readingDetailsLoading()) {
        <p role="status">Loading reading details...</p>
      }

      @if (readingDetailsError()) {
        <p role="alert">{{ readingDetailsError() }}</p>
      }

      @if (loading()) {
        <p role="status">Loading air-quality readings...</p>
      } @else if (error()) {
        <p role="alert">{{ error() }}</p>
      } @else if (readings().length) {
        <ul aria-label="Air-quality readings">
          @for (reading of readings(); track reading._id) {
            <li>
              @if (editingReadingId() === reading._id) {
                <form class="inline-form" (ngSubmit)="updateReading()">
                  <div class="field">
                    <label for="edit-type">Reading type</label>
                    <select id="edit-type" name="editType" [(ngModel)]="editType" required>
                      <option value="pollutant">Pollutant</option>
                      <option value="index">Index</option>
                    </select>
                  </div>

                  <div class="field">
                    <label for="edit-name">Name</label>
                    <input
                      id="edit-name"
                      name="editName"
                      type="text"
                      [(ngModel)]="editName"
                      required
                      maxlength="100"
                    />
                  </div>

                  <div class="field">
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
                  </div>

                  <div class="buttons">
                    <button type="submit" class="primary" [disabled]="updating()">
                      {{ updating() ? 'Saving...' : 'Save Changes' }}
                    </button>
                    <button type="button" (click)="cancelEdit()">Cancel</button>
                  </div>

                  @if (editFeedback()) {
                    <p class="field-error" role="alert">{{ editFeedback() }}</p>
                  }
                </form>
              } @else {
                <div class="row">
                  <div class="summary">
                    <strong>{{ reading.name }}</strong>
                    <span class="badge">{{ reading.type }}</span>
                    <span class="value">{{ reading.value }}</span>
                  </div>

                  <div class="buttons">
                    <button
                      type="button"
                      (click)="
                        selectedReading()?._id === reading._id
                          ? closeDetails()
                          : viewReading(reading._id)
                      "
                      [disabled]="loadingReadingId() === reading._id"
                    >
                      {{
                        loadingReadingId() === reading._id
                          ? 'Loading...'
                          : selectedReading()?._id === reading._id
                            ? 'Hide details'
                            : 'View details'
                      }}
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
                        class="danger"
                        (click)="deleteReading(reading)"
                        [disabled]="deletingReadingId() === reading._id || updating()"
                      >
                        {{ deletingReadingId() === reading._id ? 'Deleting...' : 'Delete' }}
                      </button>
                    </ng-container>
                  </div>
                </div>

                @if (selectedReading(); as selected) {
                  @if (selected._id === reading._id) {
                    <dl class="details" aria-label="Air-quality reading details">
                      <div><dt>ID</dt><dd>{{ selected._id }}</dd></div>
                      <div><dt>Name</dt><dd>{{ selected.name }}</dd></div>
                      <div><dt>Type</dt><dd>{{ selected.type }}</dd></div>
                      <div><dt>Value</dt><dd>{{ selected.value }}</dd></div>
                    </dl>
                  }
                }
              }
            </li>
          }
        </ul>
      } @else {
        <p role="status">No air-quality readings are available for this weather record.</p>
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .back {
      display: inline-block;
      margin-bottom: 0.75rem;
      color: #1d4ed8;
    }

    .back:focus-visible {
      outline: 3px solid #2563eb;
      outline-offset: 2px;
    }

    .page-heading {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 1rem;
    }

    .page-heading h1 {
      margin: 0;
    }

    .notice {
      margin: 0 0 1rem;
      padding: 0.75rem 1rem;
      border-left: 4px solid #2563eb;
      background: #eef4ff;
    }

    .panel {
      margin-bottom: 1.25rem;
      padding: 1rem;
      border: 1px solid #d7e0ed;
      background: #f8fafd;
    }

    .panel h2 {
      margin-top: 0;
    }

    ul {
      display: grid;
      gap: 0.5rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      padding: 0.75rem 1rem;
      border: 1px solid #d7e0ed;
      background: white;
    }

    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .summary {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0.75rem;
    }

    .badge {
      padding: 0.125rem 0.5rem;
      border-radius: 999px;
      background: #e6edf7;
      color: #1e3a5f;
      font-size: 0.8125rem;
    }

    .value {
      color: #455468;
      font-variant-numeric: tabular-nums;
    }

    .details {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
      gap: 0.75rem;
      margin: 0.75rem 0 0;
      padding-top: 0.75rem;
      border-top: 1px solid #e6edf7;
    }

    .details dt {
      color: #455468;
      font-size: 0.8125rem;
    }

    .details dd {
      margin: 0;
      overflow-wrap: anywhere;
    }

    .inline-form {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 0.75rem;
    }

    .field {
      display: grid;
      gap: 0.25rem;
      flex: 1 1 10rem;
      max-width: 16rem;
    }

    .field-error {
      flex-basis: 100%;
      margin: 0;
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

    .primary {
      border: 1px solid #1d4ed8;
      background: #2563eb;
      color: white;
    }

    .danger {
      border: 1px solid #b91c1c;
      background: white;
      color: #b91c1c;
    }

    .buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
  `,
})
export class AirQuality implements OnInit {
  /** api used by this component or service; */
  private readonly api = inject(ApiService);

  /** weather Id used by this component or service; */
  protected readonly weatherId = inject(ActivatedRoute).snapshot.paramMap.get('id');

  /** readings used by this component or service; */
  protected readings = signal<AirQualityReading[]>([]);
  /** selected Reading used by this component or service; */
  protected selectedReading = signal<AirQualityReading | null>(null);

  /** loading used by this component or service; */
  protected loading = signal(false);
  /** saving used by this component or service; */
  protected saving = signal(false);
  /** updating used by this component or service; */
  protected updating = signal(false);
  /** show Add Form used by this component or service; */
  protected showAddForm = signal(false);

  /** loading Reading Id used by this component or service; */
  protected loadingReadingId = signal<string | null>(null);
  /** deleting Reading Id used by this component or service; */
  protected deletingReadingId = signal<string | null>(null);

  /** reading Details Loading used by this component or service; */
  protected readingDetailsLoading = signal(false);
  /** reading Details Error used by this component or service; */
  protected readingDetailsError = signal('');

  /** error used by this component or service; */
  protected error = signal('');

  /** type used by this component or service; */
  protected type: '' | 'pollutant' | 'index' = '';
  /** name used by this component or service; */
  protected name = '';
  /** value used by this component or service; */
  protected value = '';
  /** feedback used by this component or service; */
  protected feedback = signal('');

  /** editing Reading Id used by this component or service; */
  protected editingReadingId = signal<string | null>(null);
  /** edit Type used by this component or service; */
  protected editType: 'pollutant' | 'index' = 'pollutant';
  /** edit Name used by this component or service; */
  protected editName = '';
  /** edit Value used by this component or service; */
  protected editValue = '';
  /** edit Feedback used by this component or service; */
  protected editFeedback = signal('');

  /**
   * Runs ng on init data or state.
   */
  ngOnInit(): void {
    if (!this.weatherId) {
      this.error.set('Select a weather record to see its air-quality readings.');
      return;
    }

    this.loadReadings();
  }

  /**
   * Updates toggle add form data or state.
   */
  protected toggleAddForm(): void {
    this.showAddForm.update((open) => !open);
    this.feedback.set('');
  }

  // GET all air-quality readings
  /**
   * Retrieves load readings data or state.
   */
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
  /**
   * Handles view reading data or state.
   * @param readingId The air-quality reading identifier.
   */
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

  /**
   * Handles close details data or state.
   */
  protected closeDetails(): void {
    this.selectedReading.set(null);
    this.readingDetailsError.set('');
  }

  // Start editing
  /**
   * Handles start edit data or state.
   * @param reading The reading value.
   */
  protected startEdit(reading: AirQualityReading): void {
    this.editingReadingId.set(reading._id);
    this.editType = reading.type;
    this.editName = reading.name;
    this.editValue = String(reading.value);
    this.editFeedback.set('');
    this.feedback.set('');
  }

  /**
   * Handles cancel edit data or state.
   */
  protected cancelEdit(): void {
    this.editingReadingId.set(null);
    this.editType = 'pollutant';
    this.editName = '';
    this.editValue = '';
    this.editFeedback.set('');
  }

  // PATCH update air-quality reading
  /**
   * Updates update reading data or state.
   */
  protected updateReading(): void {
    /** Defines reading Id for application use. */
const readingId = this.editingReadingId();
    /** Defines reading Value for application use. */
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

    /** Defines updated Type for application use. */
const updatedType = this.editType;
    /** Defines updated Name for application use. */
const updatedName = this.editName.trim();
    /** Defines updated Value for application use. */
const updatedValue = readingValue;

    /** Defines request for application use. */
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

              /** Defines current Selected for application use. */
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
  /**
   * Deletes delete reading data or state.
   * @param reading The reading value.
   */
  protected deleteReading(reading: AirQualityReading): void {
    if (!this.weatherId) return;

    /** Defines confirmed for application use. */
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

  /**
   * Handles on type change data or state.
   * @param event The UI event containing the updated value.
   */
  protected onTypeChange(event: Event): void {
    /** Defines value for application use. */
const value = (event.target as HTMLSelectElement).value;
    this.type = value === 'pollutant' || value === 'index' ? value : '';
  }

  /**
   * Handles on name input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onNameInput(event: Event): void {
    this.name = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on value input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onValueInput(event: Event): void {
    this.value = (event.target as HTMLInputElement).value;
  }

  // POST create air-quality reading
  /**
   * Creates submit reading data or state.
   */
  protected submitReading(): void {
    /** Defines reading Value for application use. */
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
          this.showAddForm.set(false);
        },
        error: (error: unknown) => {
          this.feedback.set(this.errorMessage(error, 'Unable to save this reading.'));
          this.saving.set(false);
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
    return error instanceof HttpErrorResponse ? (error.error?.message ?? fallback) : fallback;
  }
}