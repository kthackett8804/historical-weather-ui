import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import type { User, UserRole, UpdateUserRequest } from '../../models';
import { ApiService } from '../../services/api.service';
import { ValidationService } from '../../services/validation.service';

/** Angular class that implements admin Users behavior. */
@Component({
  selector: 'app-admin-users',
  template: `
    <section aria-labelledby="admin-title">
      <header class="page-heading">
        <p class="eyebrow">ADMINISTRATION</p>
        <h1 id="admin-title">User Management</h1>
        <p class="page-description">Manage account details, roles, and access.</p>
      </header>

      @if (loading()) {
        <p class="state-message" role="status">Loading users...</p>
      } @else if (error()) {
        <p class="state-message error" role="alert">{{ error() }}</p>
      } @else if (users().length) {
        <div class="list-heading">
          <h2>Accounts</h2>
          <p>{{ allUsers().length }} total</p>
        </div>
        <div class="table-wrap">
          <table>
            <caption>
              Registered user accounts
            </caption>
            <thead>
              <tr>
                <th scope="col">Username</th>
                <th scope="col">Email</th>
                <th scope="col">Role</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (user of users(); track user._id) {
                <tr>
                  <th scope="row">{{ user.username }}</th>
                  <td>{{ user.email }}</td>
                  <td>
                    <label class="visually-hidden" [for]="'role-' + user._id">
                      Role for {{ user.username }}
                    </label>
                    <select
                      [id]="'role-' + user._id"
                      [value]="user.role"
                      (change)="changeRole(user, $event)"
                      [disabled]="savingId() === user._id"
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>
                    <div class="actions">
                      <button
                        type="button"
                        class="secondary-button"
                        (click)="editUser(user._id)"
                        [disabled]="loadingDetails()"
                        [attr.aria-label]="'Edit ' + user.username"
                      >
                        Edit
                      </button>

                      @if (pendingDeleteId() === user._id) {
                        <span class="delete-confirmation" role="status">
                          Delete {{ user.username }}?
                        </span>
                        <button
                          type="button"
                          class="danger-button"
                          (click)="deleteUser(user)"
                          [disabled]="savingId() === user._id"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          class="secondary-button"
                          (click)="pendingDeleteId.set(null)"
                        >
                          Cancel
                        </button>
                      } @else {
                        <button
                          type="button"
                          class="danger-button"
                          (click)="pendingDeleteId.set(user._id)"
                          [attr.aria-label]="'Delete ' + user.username"
                        >
                          Delete
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <p class="empty-state" role="status">No user records are available.</p>
      }

      @if (allUsers().length) {
        <nav class="pagination" aria-label="User pagination">
          <div class="page-navigation">
            <button
              type="button"
              class="secondary-button"
              (click)="previousPage()"
              [disabled]="currentPage() === 1"
            >
              Previous
            </button>
            <span>Page {{ currentPage() }} of {{ totalPages() }}</span>
            <button
              type="button"
              class="secondary-button"
              (click)="nextPage()"
              [disabled]="currentPage() >= totalPages()"
            >
              Next
            </button>
          </div>

          <div class="pagination-settings">
            <label for="admin-custom-per-page">Rows per page</label>
            <input
              id="admin-custom-per-page"
              type="number"
              min="1"
              max="1000"
              [value]="perPage()"
              (change)="onPerPageChange($event)"
            />

            <label for="admin-go-to-page">Go to page</label>
            <input
              id="admin-go-to-page"
              type="number"
              min="1"
              [max]="totalPages()"
              [value]="currentPage()"
              (change)="onGoToPageChange($event)"
            />
          </div>
        </nav>
      }

      @if (loadingDetails()) {
        <p class="state-message" role="status">Loading account editor...</p>
      }

      @if (detailsError()) {
        <p class="state-message error" role="alert">{{ detailsError() }}</p>
      }

      @if (selectedUser(); as user) {
        <section class="user-editor" aria-labelledby="edit-title">
          <header class="editor-heading">
            <div>
              <p class="eyebrow">ACCOUNT DETAILS</p>
              <h2 id="edit-title">Edit {{ user.username }}</h2>
            </div>
            <button
              type="button"
              class="close-button"
              aria-label="Close account editor"
              (click)="closeDetails()"
              [disabled]="savingId() === user._id"
            >
              &times;
            </button>
          </header>

          <form class="editor-form" (submit)="saveUser($event, user)">
            <label for="edit-username">Username</label>
            <input
              id="edit-username"
              type="text"
              [value]="editUsername()"
              (input)="editUsername.set($any($event.target).value)"
              required
              maxlength="20"
            />

            <label for="edit-email">Email</label>
            <input
              id="edit-email"
              type="email"
              [value]="editEmail()"
              (input)="editEmail.set($any($event.target).value)"
              required
              maxlength="254"
            />

            <div class="actions">
              <button
                type="submit"
                class="primary-button"
                [disabled]="savingId() === user._id"
              >
                {{ savingId() === user._id ? 'Submitting...' : 'Submit' }}
              </button>
              <button
                type="button"
                class="secondary-button"
                (click)="cancelEdit()"
                [disabled]="savingId() === user._id"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      }

      <p role="status" aria-live="polite">{{ feedback() }}</p>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .page-heading {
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

    .page-description {
      margin: 0.5rem 0 0;
      color: #536b87;
    }

    .list-heading {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 0.75rem;
    }

    .list-heading h2 {
      font-size: 1.125rem;
    }

    .list-heading p {
      margin: 0;
      color: #536b87;
      font-size: 0.875rem;
    }

    .table-wrap {
      max-width: 100%;
      overflow-x: auto;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: white;
    }

    table {
      width: 100%;
      min-width: 46rem;
      border-collapse: collapse;
      background: white;
    }

    caption {
      padding: 0.75rem 1rem;
      color: #536b87;
      text-align: left;
      font-size: 0.875rem;
    }

    th,
    td {
      padding: 0.75rem;
      border-top: 1px solid #e3eaf3;
      text-align: left;
    }

    thead th {
      color: #536b87;
      background: #f4f7fb;
      font-size: 0.8125rem;
      font-weight: 700;
    }

    tbody tr:hover {
      background: #f8fafd;
    }

    tbody th {
      color: #172b46;
      font-weight: 700;
    }

    select,
    input,
    button {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      font: inherit;
    }

    select,
    input {
      border: 1px solid #b8c6d8;
      border-radius: 0.25rem;
      color: #172b46;
      background: white;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }

    .actions button,
    .pagination button {
      min-height: 2.5rem;
      padding: 0.4rem 0.75rem;
    }

    .primary-button,
    .secondary-button,
    .danger-button,
    .close-button {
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

    .danger-button {
      color: #a32121;
      background: #fff;
    }

    .danger-button:hover:not(:disabled) {
      border-color: #e6bcbc;
      background: #fff7f7;
    }

    button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    button:focus-visible,
    select:focus-visible,
    input:focus-visible {
      outline: 3px solid #1d67c8;
      outline-offset: 2px;
    }

    .delete-confirmation {
      color: #a32121;
      font-size: 0.875rem;
    }

    .user-editor {
      margin-top: 1.5rem;
      padding: 1.5rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: white;
    }

    .editor-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .editor-heading h2 {
      font-size: 1.125rem;
    }

    .close-button {
      display: grid;
      width: 2.5rem;
      min-height: 2.5rem;
      place-items: center;
      padding: 0;
      color: #536b87;
      background: white;
      font-size: 1.5rem;
      line-height: 1;
    }

    .editor-form {
      display: grid;
      gap: 0.5rem;
      max-width: 32rem;
    }

    .editor-form label,
    .pagination-settings label {
      color: #172b46;
      font-size: 0.875rem;
      font-weight: 700;
    }

    .editor-form input {
      width: 100%;
      margin-bottom: 0.5rem;
    }

    .editor-form .actions {
      margin-top: 0.25rem;
    }

    .pagination {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-block: 1rem 1.5rem;
      padding: 0.75rem 1rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
      background: white;
    }

    .page-navigation,
    .pagination-settings {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
    }

    .page-navigation span {
      color: #536b87;
      font-size: 0.875rem;
    }

    .pagination-settings input {
      width: 5rem;
    }

    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    .state-message,
    .empty-state {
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
      .user-editor {
        padding: 1rem;
      }

      .pagination,
      .page-navigation,
      .pagination-settings {
        align-items: stretch;
        flex-direction: column;
      }

      .page-navigation button {
        width: 100%;
      }

      .pagination-settings input {
        width: 100%;
      }
    }
  `,
})
export class AdminUsers implements OnInit {
  /** api used by this component or service; */
  private readonly api = inject(ApiService);
  /** validation used by this component or service; */
  private readonly validation = inject(ValidationService);
  /** page Storage Key used by this component or service; */
  private readonly pageStorageKey = 'admin-users-page';
  /** per Page Storage Key used by this component or service; */
  private readonly perPageStorageKey = 'admin-users-per-page';

  /** users used by this component or service; */
  protected users = signal<User[]>([]);
  /** all Users used by this component or service; */
  protected allUsers = signal<User[]>([]);
  /** current Page used by this component or service; */
  protected currentPage = signal(1);
  /** per Page used by this component or service; */
  protected perPage = signal(10);
  /** loading used by this component or service; */
  protected loading = signal(false);
  /** error used by this component or service; */
  protected error = signal('');
  /** feedback used by this component or service; */
  protected feedback = signal('');

  /** saving Id used by this component or service; */
  protected savingId = signal<string | null>(null);
  /** pending Delete Id used by this component or service; */
  protected pendingDeleteId = signal<string | null>(null);

  /** selected User used by this component or service; */
  protected selectedUser = signal<User | null>(null);
  /** loading Details used by this component or service; */
  protected loadingDetails = signal(false);
  /** details Error used by this component or service; */
  protected detailsError = signal('');

  /** edit Username used by this component or service; */
  protected editUsername = signal('');
  /** edit Email used by this component or service; */
  protected editEmail = signal('');

  /** total Pages used by this component or service; */
  protected totalPages = () =>
    Math.max(1, Math.ceil(this.allUsers().length / this.perPage()));

  /**
   * Runs ng on init data or state.
   */
  ngOnInit(): void {
    /** Defines stored Page for application use. */
const storedPage = Number(sessionStorage.getItem(this.pageStorageKey));
    if (Number.isSafeInteger(storedPage) && storedPage > 0) {
      this.currentPage.set(storedPage);
    }

    /** Defines stored Per Page for application use. */
const storedPerPage = Number(sessionStorage.getItem(this.perPageStorageKey));
    if (Number.isSafeInteger(storedPerPage) && storedPerPage > 0 && storedPerPage <= 1000) {
      this.perPage.set(storedPerPage);
    }

    this.loading.set(true);

    this.api.getUsers().subscribe({
      next: (response) => {
        this.allUsers.set(response.users);
        this.refreshPage();
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(this.errorMessage(error, 'Unable to load users.'));
        this.loading.set(false);
      },
    });
  }

  // Load an individual user directly into the editor.
  /**
   * Handles edit user data or state.
   * @param userId The user identifier.
   */
  protected editUser(userId: string): void {
    this.selectedUser.set(null);
    this.detailsError.set('');
    this.loadingDetails.set(true);

    this.api.getUser(userId).subscribe({
      next: (response) => {
        this.selectedUser.set(response.user);
        this.editUsername.set(response.user.username);
        this.editEmail.set(response.user.email);
        this.loadingDetails.set(false);
      },
      error: (error: unknown) => {
        this.detailsError.set(this.errorMessage(error, 'Unable to load user details.'));
        this.loadingDetails.set(false);
      },
    });
  }

  /**
   * Handles cancel edit data or state.
   */
  protected cancelEdit(): void {
    this.closeDetails();
    this.feedback.set('');
  }

  /**
   * Handles close details data or state.
   */
  protected closeDetails(): void {
    this.selectedUser.set(null);
    this.detailsError.set('');
  }

  // Save the username and email entered in the edit form.
  /**
   * Updates save user data or state.
   * @param event The UI event containing the updated value.
   * @param user The user value.
   */
  protected saveUser(event: Event, user: User): void {
    event.preventDefault();

    /** Defines username for application use. */
const username = this.editUsername().trim();
    /** Defines email for application use. */
const email = this.editEmail().trim();

    /** Defines username Validation for application use. */
const usernameValidation = this.validation.validateUsername(username);
    /** Defines email Validation for application use. */
const emailValidation = this.validation.validateEmail(email);
    if (!usernameValidation.valid || !emailValidation.valid) {
      this.feedback.set(
        usernameValidation.error ?? emailValidation.error ?? 'Enter valid user details.',
      );
      return;
    }

    /** Defines request for application use. */
const request: UpdateUserRequest = { username, email };
    this.savingId.set(user._id);
    this.feedback.set('');

    this.api.updateUser(user._id, request).subscribe({
      next: () => {
              /** Defines updated User for application use. */
  const updatedUser = { ...user, ...request };

        this.allUsers.update((users) =>
          users.map((item) => (item._id === user._id ? updatedUser : item)),
        );
        this.refreshPage();
        this.selectedUser.set(null);
        this.feedback.set('User details updated.');
        this.savingId.set(null);
      },
      error: (error: unknown) => {
        this.feedback.set(this.errorMessage(error, 'Unable to update this user.'));
        this.savingId.set(null);
      },
    });
  }

  // Update a user's role using the separate admin-only endpoint
  /**
   * Updates change role data or state.
   * @param user The user value.
   * @param event The UI event containing the updated value.
   */
  protected changeRole(user: User, event: Event): void {
    /** Defines role for application use. */
const role = (event.target as HTMLSelectElement).value as UserRole;

    if (role === user.role) return;

    this.savingId.set(user._id);
    this.feedback.set('');

    this.api.updateUserRole(user._id, { role }).subscribe({
      next: () => {
        this.allUsers.update((users) =>
          users.map((item) => (item._id === user._id ? { ...item, role } : item)),
        );
        this.refreshPage();

        if (this.selectedUser()?._id === user._id) {
          this.selectedUser.update((item) => (item ? { ...item, role } : null));
        }

        this.feedback.set('User role updated.');
        this.savingId.set(null);
      },
      error: (error: unknown) => {
        this.feedback.set(this.errorMessage(error, 'Unable to update this role.'));
        this.savingId.set(null);
      },
    });
  }

  // Delete a user
  /**
   * Deletes delete user data or state.
   * @param user The user value.
   */
  protected deleteUser(user: User): void {
    this.savingId.set(user._id);

    this.api.deleteUser(user._id).subscribe({
      next: () => {
        this.allUsers.update((users) => users.filter((item) => item._id !== user._id));
        this.refreshPage();

        if (this.selectedUser()?._id === user._id) {
          this.closeDetails();
        }

        this.pendingDeleteId.set(null);
        this.feedback.set('User deleted.');
        this.savingId.set(null);
      },
      error: (error: unknown) => {
        this.feedback.set(this.errorMessage(error, 'Unable to delete this user.'));
        this.savingId.set(null);
      },
    });
  }

  /**
   * Handles previous page data or state.
   */
  protected previousPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update((page) => page - 1);
      this.refreshPage();
    }
  }

  /**
   * Handles next page data or state.
   */
  protected nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update((page) => page + 1);
      this.refreshPage();
    }
  }

  /**
   * Handles on per page change data or state.
   * @param event The UI event containing the updated value.
   */
  protected onPerPageChange(event: Event): void {
    /** Defines value for application use. */
const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isInteger(value) || value < 1) return;

    this.perPage.set(Math.min(value, 1000));
    this.currentPage.set(1);
    this.refreshPage();
  }

  /**
   * Handles on go to page change data or state.
   * @param event The UI event containing the updated value.
   */
  protected onGoToPageChange(event: Event): void {
    /** Defines value for application use. */
const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isInteger(value) || value < 1) return;

    this.currentPage.set(Math.min(value, this.totalPages()));
    this.refreshPage();
  }

  /**
   * Runs refresh page data or state.
   */
  private refreshPage(): void {
    this.currentPage.set(Math.min(this.currentPage(), this.totalPages()));
    /** Defines start for application use. */
const start = (this.currentPage() - 1) * this.perPage();
    this.users.set(this.allUsers().slice(start, start + this.perPage()));
    this.savePagination();
  }

  /**
   * Updates save pagination data or state.
   */
  private savePagination(): void {
    sessionStorage.setItem(this.pageStorageKey, String(this.currentPage()));
    sessionStorage.setItem(this.perPageStorageKey, String(this.perPage()));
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
