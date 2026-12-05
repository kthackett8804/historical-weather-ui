
import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AdminOnlyDirective } from '../../components/admin-only/admin-only.directive';
import type {
  AstronomicalEvent,
  CreateAstronomicalEventRequest,
  UpdateAstronomicalEventRequest,
} from '../../models';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-astronomical-events',
  imports: [AdminOnlyDirective, DatePipe, FormsModule],
  template: `
    <section aria-labelledby="events-title">
      <h1 id="events-title">Astronomical Events</h1>

      @if (loading()) {
        <p role="status">Loading astronomical events...</p>
      } @else if (error()) {
        <p role="alert">{{ error() }}</p>
      } @else if (events().length) {
        <ul aria-label="Astronomical events">
          @for (event of events(); track event._id) {
            <li>
              <strong>{{ event.event }}</strong>

              <span>
                · {{ event.time ? (event.time | date: 'medium') : 'Time not recorded' }}
              </span>

              @if (event.occurs !== null) {
                <span> · {{ event.occurs ? 'Occurs' : 'Does not occur' }}</span>
              }

              <div class="buttons">
                <button
                  type="button"
                  (click)="viewEvent(event._id)"
                  [disabled]="loadingEventId() === event._id"
                >
                  {{ loadingEventId() === event._id ? 'Loading...' : 'View Details' }}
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
                    (click)="deleteEvent(event)"
                    [disabled]="deletingEventId() === event._id || updating()"
                  >
                    {{ deletingEventId() === event._id ? 'Deleting...' : 'Delete' }}
                  </button>
                </ng-container>
              </div>
            </li>
          }
        </ul>
      } @else {
        <p role="status">
          No astronomical events are available for this weather record.
        </p>
      }

      @if (selectedEvent()) {
        <section aria-labelledby="event-details-title">
          <h2 id="event-details-title">Event Details</h2>

          <p><strong>ID:</strong> {{ selectedEvent()?._id }}</p>
          <p><strong>Event:</strong> {{ selectedEvent()?.event }}</p>
          <p>
            <strong>Time:</strong>
            {{
              selectedEvent()?.time
                ? (selectedEvent()?.time | date: 'medium')
                : 'Time not recorded'
            }}
          </p>
          <p>
            <strong>Occurs:</strong>
            {{
              selectedEvent()?.occurs === null
                ? 'Not recorded'
                : selectedEvent()?.occurs
                  ? 'Yes'
                  : 'No'
            }}
          </p>

          <button type="button" (click)="closeDetails()">
            Close Details
          </button>
        </section>
      }

      @if (detailsLoading()) {
        <p role="status">Loading event details...</p>
      }

      @if (detailsError()) {
        <p role="alert">{{ detailsError() }}</p>
      }

      @if (editingEventId()) {
        <section aria-labelledby="edit-event-title">
          <h2 id="edit-event-title">Edit Astronomical Event</h2>

          <form (ngSubmit)="updateEvent()">
            <label for="edit-event-name">Event</label>
            <input
              id="edit-event-name"
              name="editEventName"
              type="text"
              maxlength="100"
              [(ngModel)]="editEventName"
              required
            />

            <label for="edit-event-time">Time (optional)</label>
            <input
              id="edit-event-time"
              name="editTime"
              type="time"
              [(ngModel)]="editTime"
            />

            <div class="buttons">
              <button type="submit" [disabled]="updating()">
                {{ updating() ? 'Saving...' : 'Save Changes' }}
              </button>

              <button type="button" (click)="cancelEdit()">
                Cancel
              </button>
            </div>

            <p role="status">{{ editFeedback() }}</p>
          </form>
        </section>
      }

      @if (weatherId) {
        <section aria-labelledby="event-form-title">
          <h2 id="event-form-title">Add an astronomical event</h2>

          <form (ngSubmit)="submitEvent()">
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

            <label for="event-time">Time (optional)</label>
            <input
              id="event-time"
              name="time"
              type="time"
              [ngModel]="time"
              (input)="onTimeInput($event)"
            />

            <button type="submit" [disabled]="saving()">
              {{ saving() ? 'Saving...' : 'Save Event' }}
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
export class AstronomicalEvents implements OnInit {
  private readonly api = inject(ApiService);

  protected readonly weatherId =
    inject(ActivatedRoute).snapshot.paramMap.get('id');

  protected events = signal<AstronomicalEvent[]>([]);
  protected selectedEvent = signal<AstronomicalEvent | null>(null);

  protected loading = signal(false);
  protected saving = signal(false);
  protected updating = signal(false);

  protected loadingEventId = signal<string | null>(null);
  protected deletingEventId = signal<string | null>(null);

  protected detailsLoading = signal(false);
  protected detailsError = signal('');

  protected error = signal('');

  protected eventName = '';
  protected time = '';
  protected feedback = signal('');

  protected editingEventId = signal<string | null>(null);
  protected editEventName = '';
  protected editTime = '';
  protected editFeedback = signal('');

  ngOnInit(): void {
    if (!this.weatherId) {
      this.error.set(
        'Select a weather record to see its astronomical events.'
      );
      return;
    }

    this.loadEvents();
  }

  // GET all astronomical events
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
        this.error.set(
          this.errorMessage(error, 'Unable to load astronomical events.')
        );
        this.loading.set(false);
      },
    });
  }

  // GET an individual astronomical event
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
        this.detailsError.set(
          this.errorMessage(error, 'Unable to load event details.')
        );
        this.loadingEventId.set(null);
        this.detailsLoading.set(false);
      },
    });
  }

  protected closeDetails(): void {
    this.selectedEvent.set(null);
    this.detailsError.set('');
  }

  // Start editing an event
  protected startEdit(event: AstronomicalEvent): void {
    this.editingEventId.set(event._id);
    this.editEventName = event.event;
    this.editTime = this.formatTime(event.time);
    this.editFeedback.set('');
  }

  protected cancelEdit(): void {
    this.editingEventId.set(null);
    this.editEventName = '';
    this.editTime = '';
    this.editFeedback.set('');
  }

  // PATCH update an astronomical event
  protected updateEvent(): void {
    const eventId = this.editingEventId();

    if (!this.weatherId || !eventId || !this.editEventName.trim()) {
      this.editFeedback.set('Enter an event name to continue.');
      return;
    }

    const updatedName = this.editEventName.trim();
    const updatedTime = this.editTime || null;

    const request: UpdateAstronomicalEventRequest = {
      event: updatedName,
      time: updatedTime,
    };

    this.updating.set(true);
    this.editFeedback.set('');

    this.api.updateAstronomicalEvent(
      this.weatherId,
      eventId,
      request
    ).subscribe({
      next: () => {
        this.events.update((events) =>
          events.map((event) =>
            event._id === eventId
              ? {
                  ...event,
                  event: updatedName,
                  time: updatedTime,
                }
              : event
          )
        );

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
        this.editFeedback.set(
          this.errorMessage(error, 'Unable to update this event.')
        );
        this.updating.set(false);
      },
    });
  }

  // DELETE an astronomical event
  protected deleteEvent(event: AstronomicalEvent): void {
    if (!this.weatherId) return;

    const confirmed = confirm(
      'Are you sure you want to delete this astronomical event?'
    );

    if (!confirmed) return;

    this.deletingEventId.set(event._id);
    this.feedback.set('');

    this.api.deleteAstronomicalEvent(
      this.weatherId,
      event._id
    ).subscribe({
      next: () => {
        this.events.update((events) =>
          events.filter((item) => item._id !== event._id)
        );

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
        this.feedback.set(
          this.errorMessage(error, 'Unable to delete this event.')
        );
        this.deletingEventId.set(null);
      },
    });
  }

  protected onEventNameInput(event: Event): void {
    this.eventName = (event.target as HTMLInputElement).value;
  }

  protected onTimeInput(event: Event): void {
    this.time = (event.target as HTMLInputElement).value;
  }

  // POST create an astronomical event
  protected submitEvent(): void {
    if (!this.weatherId || !this.eventName.trim()) {
      this.feedback.set('Enter an event name to continue.');
      return;
    }

    const request: CreateAstronomicalEventRequest = {
      event: this.eventName.trim(),
      time: this.time || null,
    };

    this.saving.set(true);
    this.feedback.set('');

    this.api.createAstronomicalEvent(this.weatherId, request).subscribe({
      next: (response) => {
        this.events.update((events) => [
          ...events,
          response.astronomical_event,
        ]);

        this.feedback.set('Event saved.');
        this.saving.set(false);

        this.eventName = '';
        this.time = '';
      },
      error: (error: unknown) => {
        this.feedback.set(
          this.errorMessage(error, 'Unable to save this event.')
        );
        this.saving.set(false);
      },
    });
  }

  private formatTime(value: string | null): string {
    if (!value) return '';

    // Convert an ISO date/time value into the HH:mm format used by time inputs.
    if (value.includes('T')) {
      return value.substring(11, 16);
    }

    return value.substring(0, 5);
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof HttpErrorResponse
      ? error.error?.message ?? fallback
      : fallback;
  }
}
