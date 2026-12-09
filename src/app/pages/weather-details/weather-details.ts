import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminOnlyDirective } from '../../components/admin-only/admin-only.directive';
import { TemperatureColor } from '../../components/temperature-color/temperature-color';
import type { UpdateWeatherReviewRequest, WeatherRecord, WeatherReview } from '../../models';
import { ApiService } from '../../services/api.service';

/** Angular class that implements weather Details behavior. */
@Component({
  selector: 'app-weather-details',
  imports: [AdminOnlyDirective, FormsModule, RouterLink, TemperatureColor],
  template: `
    <section aria-labelledby="details-title">
      <header class="page-heading">
        <p class="eyebrow">WEATHER RECORD</p>
        <h1 id="details-title">Weather Details</h1>
        <a class="back-link" routerLink="/weather">Back to Weather Explorer</a>
      </header>
      @if (loading()) {
        <p class="state-message" role="status">Loading weather details...</p>
      } @else if (error()) {
        <p class="state-message error" role="alert">{{ error() }}</p>
      } @else if (weather(); as record) {
        <article class="weather-overview">
          <div class="record-heading">
            <div>
              <p class="eyebrow">{{ record.country }}</p>
              <h2>{{ record.location_name }}</h2>
              <p class="condition">{{ record.condition_text }}</p>
            </div>
            <p class="temperature">
              <app-temperature-color [temperature]="record.temperature_celsius" />
            </p>
          </div>
          <dl class="weather-facts">
            <div>
              <dt>Last updated</dt>
              <dd>{{ record.last_updated }}</dd>
            </div>
            <div>
              <dt>Precipitation</dt>
              <dd>{{ record.precip_mm }} mm</dd>
            </div>
          </dl>
          <nav class="related-links" aria-label="Related weather details">
            <a [routerLink]="['/weather', record._id, 'air-quality']">Explore air quality</a>
            <a [routerLink]="['/weather', record._id, 'astronomical-events']">
              Explore astronomical events
            </a>
          </nav>
        </article>
      } @else {
        <p class="state-message" role="status">
          {{
            weatherId
              ? 'No weather record found for this ID.'
              : 'Select a weather record to see details.'
          }}
        </p>
      }

      <section class="reviews-panel" aria-labelledby="reviews-title">
        <header class="section-heading">
          <div>
            <p class="eyebrow">COMMUNITY</p>
            <h2 id="reviews-title">Reviews</h2>
          </div>
          <span>{{ reviews().length }} {{ reviews().length === 1 ? 'review' : 'reviews' }}</span>
        </header>
        @if (reviews().length) {
          <ul class="review-list">
            @for (review of reviews(); track review._id) {
              <li class="review-card">
                <div class="review-heading">
                  <h3>{{ review.username }}</h3>
                  <div
                    class="review-rating"
                    role="img"
                    [attr.aria-label]="review.rating + ' out of 5 stars'"
                  >
                    @for (star of starIndexes(review.rating); track star) {
                      <img src="/imgs/star.png" alt="" width="20" height="20" />
                    }
                    <span class="rating-value">{{ review.rating }}/5</span>
                  </div>
                </div>
                <p>{{ review.comment }}</p>
                <div class="review-actions">
                  <button
                    type="button"
                    class="secondary-button"
                    (click)="startEdit(review)"
                    [disabled]="updating()"
                  >
                    Edit review
                  </button>
                  <ng-container *appAdminOnly>
                    <button
                      type="button"
                      class="danger-button"
                      (click)="deleteReview(review)"
                      [disabled]="deletingReviewId() === review._id"
                    >
                      {{ deletingReviewId() === review._id ? 'Deleting...' : 'Delete review' }}
                    </button>
                  </ng-container>
                </div>
                @if (editingReviewId() === review._id) {
                  <form class="edit-review-form" (submit)="updateReview($event)">
                    <label [for]="'edit-rating-' + review._id">Rating</label>
                    <select
                      [id]="'edit-rating-' + review._id"
                      class="review-input"
                      [(ngModel)]="editRating"
                      name="edit-rating"
                      required
                    >
                      <option value="1">1 star</option>
                      <option value="2">2 stars</option>
                      <option value="3">3 stars</option>
                      <option value="4">4 stars</option>
                      <option value="5">5 stars</option>
                    </select>
                    <label [for]="'edit-comment-' + review._id">Review</label>
                    <textarea
                      [id]="'edit-comment-' + review._id"
                      class="review-input"
                      [(ngModel)]="editComment"
                      name="edit-comment"
                      rows="4"
                      required
                      maxlength="1000"
                    ></textarea>
                    <div class="review-actions">
                      <button class="primary-button" type="submit" [disabled]="updating()">
                        Save changes
                      </button>
                      <button class="secondary-button" type="button" (click)="cancelEdit()">
                        Cancel
                      </button>
                    </div>
                    <p class="review-feedback" role="status">{{ editFeedback() }}</p>
                  </form>
                }
              </li>
            }
          </ul>
        } @else {
          <p>No reviews are available for this record.</p>
        }
        @if (weather()) {
          <details class="review-form-panel">
            <summary>Write a review</summary>
            <form class="review-form" (submit)="submitReview($event)" novalidate>
              <label for="rating">Rating</label>
              <select id="rating" required (change)="onRatingChange($event)">
                <option value="">Select a rating</option>
                <option value="1">1 star</option>
                <option value="2">2 stars</option>
                <option value="3">3 stars</option>
                <option value="4">4 stars</option>
                <option value="5">5 stars</option>
              </select>
              <label for="review-text">Review</label>
              <textarea
                id="review-text"
                rows="4"
                required
                maxlength="1000"
                (input)="onReviewInput($event)"
              ></textarea>
              <button class="primary-button" type="submit">Submit review</button>
              <p class="review-feedback" role="status" aria-live="polite">{{ feedback() }}</p>
            </form>
          </details>
        } @else {
          <p class="state-message">
            Review form is unavailable until a weather record is selected.
          </p>
        }
      </section>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
    section[aria-labelledby='details-title'] {
      width: min(100% - 2rem, 72rem);
      margin-inline: auto;
      padding-block: 1.5rem 3rem;
    }
    .page-heading {
      position: relative;
      margin-bottom: 1rem;
      padding-right: 14rem;
    }
    .eyebrow {
      margin: 0 0 0.25rem;
      color: #536b87;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.08em;
    }
    h1,
    h2,
    h3 {
      margin: 0;
      color: #172b46;
    }
    .back-link {
      position: absolute;
      top: 0;
      right: 0;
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
    }
    .back-link:hover {
      background: #f2f6fb;
    }
    .weather-overview,
    .reviews-panel,
    .review-form-panel {
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: white;
    }
    .weather-overview {
      padding: 1.5rem;
    }
    .record-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding-bottom: 1.25rem;
      border-bottom: 1px solid #e3eaf3;
    }
    .record-heading h2 {
      font-size: clamp(1.5rem, 4vw, 2rem);
    }
    .condition {
      margin: 0.5rem 0 0;
      color: #536b87;
    }
    .temperature {
      margin: 0;
      font-size: 1.75rem;
      font-weight: 700;
    }
    .weather-facts {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
      gap: 0.75rem;
      margin: 1.25rem 0;
    }
    .weather-facts > div {
      padding: 0.75rem;
      border: 1px solid #e3eaf3;
      border-radius: 0.375rem;
      background: #f8fafd;
    }
    dl {
      margin: 0;
    }
    dt {
      color: #536b87;
      font-size: 0.8125rem;
      font-weight: 700;
    }
    dd {
      margin: 0.25rem 0 0;
      color: #172b46;
      font-weight: 600;
    }
    .related-links,
    .review-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }
    .related-links a {
      display: inline-flex;
      min-height: 2.75rem;
      align-items: center;
      padding: 0.6rem 0.9rem;
      border: 1px solid #b8c6d8;
      border-radius: 0.25rem;
      color: #1d4f87;
      font-weight: 700;
      text-decoration: none;
    }
    .related-links a:hover {
      background: #f2f6fb;
    }
    .reviews-panel {
      margin-top: 1.5rem;
      padding: 1.25rem;
    }
    .section-heading,
    .review-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }
    .section-heading > span {
      color: #536b87;
      font-size: 0.875rem;
    }
    .review-list {
      display: grid;
      gap: 0.75rem;
      margin: 1rem 0 0;
      padding: 0;
      list-style: none;
    }
    .review-card {
      padding: 1rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.375rem;
      background: white;
    }
    .review-card h3 {
      font-size: 1rem;
    }
    .review-card > p {
      margin: 0.75rem 0 1rem;
      color: #334155;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }
    .review-rating {
      display: flex;
      align-items: center;
      gap: 0.25rem;
    }
    .review-rating img {
      display: block;
      width: 1.25rem;
      height: 1.25rem;
    }
    .rating-value {
      margin-left: 0.25rem;
      color: #536b87;
      font-size: 0.8125rem;
    }
    .primary-button,
    .secondary-button,
    .danger-button {
      display: inline-flex;
      min-height: 2.75rem;
      align-items: center;
      justify-content: center;
      padding: 0.6rem 0.9rem;
      border: 1px solid transparent;
      border-radius: 0.25rem;
      font: inherit;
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
    .danger-button {
      color: #a32121;
      background: white;
    }
    .danger-button:hover:not(:disabled) {
      border-color: #e6bcbc;
      background: #fff7f7;
    }
    button:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }
    button:focus-visible,
    select:focus-visible,
    textarea:focus-visible,
    summary:focus-visible,
    a:focus-visible {
      outline: 3px solid #1d67c8;
      outline-offset: 2px;
    }
    .edit-review-form,
    .review-form {
      display: grid;
      gap: 0.5rem;
      max-width: 32rem;
      margin-top: 1rem;
    }
    .edit-review-form label,
    .review-form label {
      color: #172b46;
      font-size: 0.875rem;
      font-weight: 700;
    }
    select,
    textarea {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      border: 1px solid #b8c6d8;
      border-radius: 0.25rem;
      background: white;
      font: inherit;
    }
    textarea {
      resize: vertical;
    }
    .review-form-panel {
      margin-top: 1rem;
    }
    .review-form-panel summary {
      padding: 1rem;
      color: #1d4f87;
      font-weight: 700;
      cursor: pointer;
    }
    .review-form {
      padding: 0 1rem 1rem;
    }
    .review-feedback {
      margin: 0;
      color: #536b87;
    }
    .state-message {
      margin: 0;
      padding: 1rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      color: #536b87;
      background: white;
    }
    .state-message.error {
      border-color: #e6bcbc;
      color: #a32121;
      background: #fff7f7;
    }
    @media (max-width: 40rem) {
      .page-heading {
        padding-right: 0;
      }
      .back-link {
        position: static;
        margin-top: 0.75rem;
      }
      .record-heading {
        align-items: flex-start;
        flex-direction: column-reverse;
      }
      .related-links {
        align-items: stretch;
        flex-direction: column;
      }
      .related-links a {
        justify-content: center;
      }
      .reviews-panel,
      .weather-overview {
        padding: 1rem;
      }
    }
  `,
})
export class WeatherDetails implements OnInit {
  /** route used by this component or service; */
  private readonly route = inject(ActivatedRoute);
  /** api used by this component or service; */
  private readonly api = inject(ApiService);
  /** weather Id used by this component or service; */
  protected weatherId: string | null = null;
  /** weather used by this component or service; */
  protected weather = signal<WeatherRecord | null>(null);
  /** reviews used by this component or service; */
  protected reviews = signal<WeatherReview[]>([]);
  /** loading used by this component or service; */
  protected loading = signal(false);
  /** error used by this component or service; */
  protected error = signal('');
  /** rating used by this component or service; */
  protected rating = '';
  /** review Text used by this component or service; */
  protected reviewText = '';
  /** feedback used by this component or service; */
  protected feedback = signal('');
  /** updating used by this component or service; */
  protected updating = signal(false);
  /** deleting Review Id used by this component or service; */
  protected deletingReviewId = signal<string | null>(null);
  /** editing Review Id used by this component or service; */
  protected editingReviewId = signal<string | null>(null);
  /** edit Rating used by this component or service; */
  protected editRating = '';
  /** edit Comment used by this component or service; */
  protected editComment = '';
  /** edit Feedback used by this component or service; */
  protected editFeedback = signal('');

  /**
   * Runs star indexes data or state.
   * @param rating The review rating.
   * @returns The result of the operation.
   */
  protected starIndexes(rating: number): number[] {
    /** Defines safe Rating for application use. */
const safeRating = Math.max(0, Math.min(5, Math.round(rating)));
    return Array.from({ length: safeRating }, (_, index) => index);
  }

  /**
   * Runs ng on init data or state.
   */
  ngOnInit(): void {
    this.weatherId = this.route.snapshot.paramMap.get('id');
    if (!this.weatherId) return;

    this.loading.set(true);
    this.api.getWeatherRecord(this.weatherId).subscribe({
      next: (response) => {
        this.weather.set(response.weather);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(
          error instanceof HttpErrorResponse
            ? (error.error?.message ?? 'Unable to load this weather record.')
            : 'Unable to load this weather record.',
        );
        this.loading.set(false);
      },
    });
    this.api.getWeatherRecordReviews(this.weatherId).subscribe({
      next: (response) => this.reviews.set(response.weather_reviews),
      error: (error: unknown) => {
        this.feedback.set(
          error instanceof HttpErrorResponse
            ? (error.error?.message ?? 'Unable to load reviews.')
            : 'Unable to load reviews.',
        );
      },
    });
  }

  /**
   * Handles on rating change data or state.
   * @param event The UI event containing the updated value.
   */
  protected onRatingChange(event: Event): void {
    this.rating = (event.target as HTMLSelectElement).value;
  }

  /**
   * Handles on review input data or state.
   * @param event The UI event containing the updated value.
   */
  protected onReviewInput(event: Event): void {
    this.reviewText = (event.target as HTMLTextAreaElement).value;
  }

  /**
   * Creates submit review data or state.
   * @param event The UI event containing the updated value.
   */
  protected submitReview(event: Event): void {
    event.preventDefault();

    if (
      !this.weatherId ||
      !this.rating ||
      !this.reviewText.trim() ||
      this.reviewText.trim().length > 1000
    ) {
      this.feedback.set('Enter a rating and review to continue.');
      return;
    }

    this.api
      .createWeatherReview(this.weatherId, {
        rating: Number(this.rating),
        comment: this.reviewText.trim(),
      })
      .subscribe({
        next: (response) => {
          this.reviews.update((reviews) => [...reviews, response.weather_review]);
          this.rating = '';
          this.reviewText = '';
          this.feedback.set('Review submitted successfully.');
        },
        error: (error: unknown) => {
          this.feedback.set(
            error instanceof HttpErrorResponse
              ? (error.error?.message ?? 'Unable to submit the review.')
              : 'Unable to submit the review.',
          );
        },
      });
  }

  /**
   * Handles start edit data or state.
   * @param review The review value.
   */
  protected startEdit(review: WeatherReview): void {
    this.editingReviewId.set(review._id);
    this.editRating = String(review.rating);
    this.editComment = review.comment;
    this.editFeedback.set('');
  }

  /**
   * Handles cancel edit data or state.
   */
  protected cancelEdit(): void {
    this.editingReviewId.set(null);
    this.editRating = '';
    this.editComment = '';
    this.editFeedback.set('');
  }

  /**
   * Updates update review data or state.
   * @param event The UI event containing the updated value.
   */
  protected updateReview(event: Event): void {
    event.preventDefault();
    /** Defines review Id for application use. */
const reviewId = this.editingReviewId();

    if (
      !this.weatherId ||
      !reviewId ||
      !this.editRating ||
      !this.editComment.trim() ||
      this.editComment.trim().length > 1000
    ) {
      this.editFeedback.set('Enter a rating and review to continue.');
      return;
    }

    /** Defines request for application use. */
const request: UpdateWeatherReviewRequest = {
      rating: Number(this.editRating),
      comment: this.editComment.trim(),
    };
    this.updating.set(true);

    this.api.updateWeatherReview(this.weatherId, reviewId, request).subscribe({
      next: () => {
        this.reviews.update((reviews) =>
          reviews.map((review) => (review._id === reviewId ? { ...review, ...request } : review)),
        );
        this.updating.set(false);
        this.cancelEdit();
        this.feedback.set('Review updated successfully.');
      },
      error: (error: unknown) => {
        this.editFeedback.set(
          error instanceof HttpErrorResponse
            ? (error.error?.message ?? 'Unable to update the review.')
            : 'Unable to update the review.',
        );
        this.updating.set(false);
      },
    });
  }

  /**
   * Deletes delete review data or state.
   * @param review The review value.
   */
  protected deleteReview(review: WeatherReview): void {
    if (!this.weatherId || !confirm('Are you sure you want to delete this review?')) {
      return;
    }

    this.deletingReviewId.set(review._id);
    this.api.deleteWeatherReview(this.weatherId, review._id).subscribe({
      next: () => {
        this.reviews.update((reviews) => reviews.filter((item) => item._id !== review._id));
        this.deletingReviewId.set(null);
        this.feedback.set('Review deleted successfully.');
      },
      error: (error: unknown) => {
        this.deletingReviewId.set(null);
        this.feedback.set(
          error instanceof HttpErrorResponse
            ? (error.error?.message ?? 'Unable to delete the review.')
            : 'Unable to delete the review.',
        );
      },
    });
  }
}
