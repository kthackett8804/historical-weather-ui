import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminOnlyDirective } from '../../components/admin-only/admin-only.directive';
import type {
  AstronomicalEvent,
  CreateAstronomicalEventRequest,
  UpdateAstronomicalEventRequest,
} from '../../models';
import { ApiService } from '../../services/api.service';

/** Angular class that implements astronomical Events behavior. */
@Component({
  selector: 'app-astronomical-events',
  imports: [AdminOnlyDirective, DatePipe, FormsModule, RouterLink],
  template: `
    <section aria-labelledby="events-title">
      @if (weatherId) {
        <a class="back" [routerLink]="['/weather', weatherId]">← Back to weather record</a>
      }

      <header class="page-heading">
        <h1 id="events-title">Astronomical Events</h1>

        @if (weatherId) {
          <button
            type="button"
            class="primary"
            [attr.aria-expanded]="showAddForm()"
            aria-controls="add-event-panel"
            (click)="toggleAddForm()"
          >
            {{ showAddForm() ? 'Close' : 'Add event' }}
          </button>
        }
      </header>

      @if (feedback()) {
        <p class="notice" role="status" aria-live="polite">{{ feedback() }}</p>
      }

      @if (weatherId && showAddForm()) {
        <section id="add-event-panel" class="panel" aria-labelledby="event-form-title">
          <h2 id="event-form-title">Add an astronomical event</h2>

          <form class="inline-form" (ngSubmit)="submitEvent()">
            <div class="field">
              <label for="event-name">Event</label>
              <input
                id="event-name"
                name="event"
                type="text"
                maxlength="100"
                [ngModel]="eventName"
                (input)="onEventNameInput($event)"
                required
              />
            </div>

            <div class="field">
              <label for="event-time">Time (optional)</label>
              <input
                id="event-time"
                name="time"
                type="time"
                [ngModel]="time"
                (input)="onTimeInput($event)"
              />
            </div>

            <button type="submit" class="primary" [disabled]="saving()">
              {{ saving() ? 'Saving...' : 'Save Event' }}
            </button>
          </form>
        </section>
      }

      @if (detailsLoading()) {
        <p role="status">Loading event details...</p>
      }

      @if (detailsError()) {
        <p role="alert">{{ detailsError() }}</p>
      }

      @if (loading()) {
        <p role="status">Loading astronomical events...</p>
      } @else if (error()) {
        <p role="alert">{{ error() }}</p>
      } @else if (events().length) {
        <ul aria-label="Astronomical events">
          @for (event of events(); track event._id) {
            <li>
              @if (editingEventId() === event._id) {
                <form class="inline-form" (ngSubmit)="updateEvent()">
                  <div class="field">
                    <label for="edit-event-name">Event</label>
                    <input
                      id="edit-event-name"
                      name="editEventName"
                      type="text"
                      maxlength="100"
                      [(ngModel)]="editEventName"
                      required
                    />
                  </div>

                  <div class="field">
                    <label for="edit-event-time">Time (optional)</label>
                    <input id="edit-event-time" name="editTime" type="time" [(ngModel)]="editTime" />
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
                    <strong>{{ event.event }}</strong>
                    <span class="value">
                      {{ event.time ? (event.time | date: 'medium') : 'Time not recorded' }}
                    </span>
                    @if (event.occurs !== null) {
                      <span class="badge">{{ event.occurs ? 'Occurs' : 'Does not occur' }}</span>
                    }
                  </div>

                  <div class="buttons">
                    <button
                      type="button"
                      (click)="
                        selectedEvent()?._id === event._id ? closeDetails() : viewEvent(event._id)
                      "
                      [disabled]="loadingEventId() === event._id"
                    >
                      {{
                        loadingEventId() === event._id
                          ? 'Loading...'
                          : selectedEvent()?._id === event._id
                            ? 'Hide details'
                            : 'View details'
                      }}
                    </button>

                    <button
                      type="button"
                      (click)="startEdit(event)"
                      [disabled]="updating() || deletingEventId() === event._id"
                    >
                      Edit
                    </button>

                    <ng-container *appAdminOnly>
                      <button
                        type="button"
                        class="danger"
                        (click)="deleteEvent(event)"
                        [disabled]="deletingEventId() === event._id || updating()"
                      >
                        {{ deletingEventId() === event._id ? 'Deleting...' : 'Delete' }}
                      </button>
                    </ng-container>
                  </div>
                </div>

                @if (selectedEvent(); as selected) {
                  @if (selected._id === event._id) {
                    <dl class="details" aria-label="Event details">
                      <div><dt>ID</dt><dd>{{ selected._id }}</dd></div>
                      <div><dt>Event</dt><dd>{{ selected.event }}</dd></div>
                      <div>
                        <dt>Time</dt>
                        <dd>{{ selected.time ? (selected.time | date: 'medium') : 'Time not recorded' }}</dd>
                      </div>
                      <div>
                        <dt>Occurs</dt>
                        <dd>
                          {{ selected.occurs === null ? 'Not recorded' : selected.occurs ? 'Yes' : 'No' }}
                        </dd>
                      </div>
                    </dl>
                  }
                }
              }
            </li>
          }
        </ul>
      } @else {
        <p role="status">No astronomical events are available for this weather record.</p>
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
    button {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      font: inherit;
    }

    button:focus-visible,
    input:focus-visible {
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
export class AstronomicalEvents implements OnInit {
  /** api used by this component or service; */
  private readonly api = inject(ApiService);

  /** weather Id used by this component or service; */
  protected readonly weatherId = inject(ActivatedRoute).snapshot.paramMap.get('id');

  /** events used by this component or service; */
  protected events = signal<AstronomicalEvent[]>([]);
  /** selected Event used by this component or service; */
  protected selectedEvent = signal<AstronomicalEvent | null>(null);

  /** loading used by this component or service; */
  protected loading = signal(false);
  /** saving used by this component or service; */
  protected saving = signal(false);
  /** updating used by this component or service; */
  protected updating = signal(false);
  /** show Add Form used by this component or service; */
  protected showAddForm = signal(false);

  /** loading Event Id used by this component or service; */
  protected loadingEventId = signal<string | null>(null);
  /** deleting Event Id used by this component or service; */
  protected deletingEventId = signal<string | null>(null);

  /** details Loading used by this component or service; */
  protected detailsLoading = signal(false);
  /** details Error used by this component or service; */
  protected detailsError = signal('');

  /** error used by this component or service; */
  protected error = signal('');

  /** event Name used by this component or service; */
  protected eventName = '';
  /** time used by this component or service; */
  protected time = '';
  /** feedback used by this component or service; */
  protected feedback = signal('');

  /** editing Event Id used by this component or service; */
  protected editingEventId = signal<string | null>(null);
  /** edit Event Name used by this component or service; */
  protected editEventName = '';
  /** edit Time used by this component or service; */
  protected editTime = '';
  /** edit Feedback used by this component or service; */
  protected editFeedback = signal('');

  /**
   * Runs ng on init data or state.
   */
  ngOnInit(): void {
    if (!this.weatherId) {
      this.error.set('Select a weather record to see its astronomical events.');
      return;
    }

    this.loadEvents();
  }

  /**
   * Updates toggle add form data or state.
   */
  protected toggleAddForm(): void {
    this.showAddForm.update((open) => !open);
    this.feedback.set('');
  }

  // GET all astronomical events
  /**
   * Retrieves load events data or state.
   */
  private loadEvents(): void {
    if (!this.weatherId) return;

    this.loading.set(true);
    this.error.set('');

    this.api.getAstronomicalEvents(this.weatherId).subscribe({
      next: (response) => {
        this.events.set(response.astronomical_events);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(this.errorMessage(error, 'Unable to load astronomical events.'));
        this.loading.set(false);
      },
    });
  }

  // GET an individual astronomical event
  /**
   * Handles view event data or state.
   * @param eventId The astronomical-event identifier.
   */
  protected viewEvent(eventId: string): void {
    if (!this.weatherId) return;

    this.loadingEventId.set(eventId);
    this.detailsLoading.set(true);
    this.detailsError.set('');
    this.selectedEvent.set(null);

    this.api.getAstronomicalEvent(this.weatherId, eventId).subscribe({
      next: (response) => {
        this.selectedEvent.set(response.astronomical_event);
        this.loadingEventId.set(null);
        this.detailsLoading.set(false);
      },
      error: (error: unknown) => {
        this.detailsError.set(this.errorMessage(error, 'Unable to load event details.'));
        this.loadingEventId.set(null);
        this.detailsLoading.set(false);
      },
    });
  }

  /**
   * Handles close details data or state.
   */
  protected closeDetails(): void {
    this.selectedEvent.set(null);
    this.detailsError.set('');
  }

  // Start editing an event
  /**
   * Handles start edit data or state.
   * @param event The UI event containing the updated value.
   */
  protected startEdit(event: AstronomicalEvent): void {
    this.editingEventId.set(event._id);
    this.editEventName = event.event;
    this.editTime = this.formatTime(event.time);
    this.editFeedback.set('');
    this.feedback.set('');
  }

  /**
   * Handles cancel edit data or state.
   */
  protected cancelEdit(): void {
    this.editingEventId.set(null);
    this.editEventName = '';
    this.editTime = '';
    this.editFeedback.set('');
  }

  // PATCH update an astronomical event
  /**
   * Updates update event data or state.
   */
  protected updateEvent(): void {
    /** Defines event Id for application use. */
const eventId = this.editingEventId();

    if (!this.weatherId || !eventId || !this.editEventName.trim()) {
      this.editFeedback.set('Enter an event name to continue.');
      return;
    }

    /** Defines updated Name for application use. */
const updatedName = this.editEventName.trim();
    /** Defines updated Time for application use. */
const updatedTime = this.editTime || null;

    /** Defines request for application use. */
const request: UpdateAstronomicalEventRequest = {
      event: updatedName,
      time: updatedTime,
    };

    this.updating.set(true);
    this.editFeedback.set('');

    this.api.updateAstronomicalEvent(this.weatherId, eventId, request).subscribe({
      next: () => {
        this.events.update((events) =>
          events.map((event) =>
            event._id === eventId ? { ...event, event: updatedName, time: updatedTime } : event,
          ),
        );

              /** Defines current Selected for application use. */
  const currentSelected = this.selectedEvent();

        if (currentSelected?._id === eventId) {
          this.selectedEvent.set({
            ...currentSelected,
            event: updatedName,
            time: updatedTime,
          });
        }

        this.updating.set(false);
        this.cancelEdit();
        this.feedback.set('Astronomical event updated successfully.');
      },
      error: (error: unknown) => {
        this.editFeedback.set(this.errorMessage(error, 'Unable to update this event.'));
        this.updating.set(false);
      },
    });
  }

  // DELETE an astronomical event
  /**
   * Deletes delete event data or state.
   * @param event The UI event containing the updated value.
   */
  protected deleteEvent(event: AstronomicalEvent): void {
    if (!this.weatherId) return;

    /** Defines confirmed for application use. */
const confirmed = confirm('Are you sure you want to delete this astronomical event?');

    if (!confirmed) return;

    this.deletingEventId.set(event._id);
    this.feedback.set('');

    this.api.deleteAstronomicalEvent(this.weatherId, event._id).subscribe({
      next: () => {
        this.events.update((events) => events.filter((item) => item._id !== event._id));

        if (this.selectedEvent()?._id === event._id) {
          this.selectedEvent.set(null);
        }

        if (this.editingEventId() === event._id) {
          this.cancelEdit();
        }

        this.deletingEventId.set(null);
        this.feedback.set('Astronomical event deleted successfully.');
      },
      error: (error: unknown) => {
        this.feedback.set(this.errorMessage(error, 'Unable to delete this event.'));
        this.deletingEventId.set(null);
      },
    });
  }

  /**
   * Handles on event name input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onEventNameInput(event: Event): void {
    this.eventName = (event.target as HTMLInputElement).value;
  }

  /**
   * Handles on time input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onTimeInput(event: Event): void {
    this.time = (event.target as HTMLInputElement).value;
  }

  // POST create an astronomical event
  /**
   * Creates submit event data or state.
   */
  protected submitEvent(): void {
    if (!this.weatherId || !this.eventName.trim()) {
      this.feedback.set('Enter an event name to continue.');
      return;
    }

    /** Defines request for application use. */
const request: CreateAstronomicalEventRequest = {
      event: this.eventName.trim(),
      time: this.time || null,
    };

    this.saving.set(true);
    this.feedback.set('');

    this.api.createAstronomicalEvent(this.weatherId, request).subscribe({
      next: (response) => {
        this.events.update((events) => [...events, response.astronomical_event]);

        this.feedback.set('Event saved.');
        this.saving.set(false);

        this.eventName = '';
        this.time = '';
        this.showAddForm.set(false);
      },
      error: (error: unknown) => {
        this.feedback.set(this.errorMessage(error, 'Unable to save this event.'));
        this.saving.set(false);
      },
    });
  }

  /**
   * Runs format time data or state.
   * @param value The value value.
   * @returns The result of the operation.
   */
  private formatTime(value: string | null): string {
    if (!value) return '';

    // Convert an ISO date/time value into the HH:mm format used by time inputs.
    if (value.includes('T')) {
      return value.substring(11, 16);
    }

    return value.substring(0, 5);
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