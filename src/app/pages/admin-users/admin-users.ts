import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import type { User, UserRole, UpdateUserRequest } from '../../models';
import { ApiService } from '../../services/api.service';
import { ValidationService } from '../../services/validation.service';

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
                {{ savingId() === user._id ? 'Saving...' : 'Save changes' }}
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
  private readonly api = inject(ApiService);
  private readonly validation = inject(ValidationService);
  private readonly pageStorageKey = 'admin-users-page';
  private readonly perPageStorageKey = 'admin-users-per-page';

  protected users = signal<User[]>([]);
  protected allUsers = signal<User[]>([]);
  protected currentPage = signal(1);
  protected perPage = signal(10);
  protected loading = signal(false);
  protected error = signal('');
  protected feedback = signal('');

  protected savingId = signal<string | null>(null);
  protected pendingDeleteId = signal<string | null>(null);

  protected selectedUser = signal<User | null>(null);
  protected loadingDetails = signal(false);
  protected detailsError = signal('');

  protected editUsername = signal('');
  protected editEmail = signal('');

  protected totalPages = () =>
    Math.max(1, Math.ceil(this.allUsers().length / this.perPage()));

  ngOnInit(): void {
    const storedPage = Number(sessionStorage.getItem(this.pageStorageKey));
    if (Number.isSafeInteger(storedPage) && storedPage > 0) {
      this.currentPage.set(storedPage);
    }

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

  protected cancelEdit(): void {
    this.closeDetails();
    this.feedback.set('');
  }

  protected closeDetails(): void {
    this.selectedUser.set(null);
    this.detailsError.set('');
  }

  // Save the username and email entered in the edit form.
  protected saveUser(event: Event, user: User): void {
    event.preventDefault();

    const username = this.editUsername().trim();
    const email = this.editEmail().trim();

    const usernameValidation = this.validation.validateUsername(username);
    const emailValidation = this.validation.validateEmail(email);
    if (!usernameValidation.valid || !emailValidation.valid) {
      this.feedback.set(
        usernameValidation.error ?? emailValidation.error ?? 'Enter valid user details.',
      );
      return;
    }

    const request: UpdateUserRequest = { username, email };
    this.savingId.set(user._id);
    this.feedback.set('');

    this.api.updateUser(user._id, request).subscribe({
      next: () => {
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
  protected changeRole(user: User, event: Event): void {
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

  protected previousPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update((page) => page - 1);
      this.refreshPage();
    }
  }

  protected nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update((page) => page + 1);
      this.refreshPage();
    }
  }

  protected onPerPageChange(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isInteger(value) || value < 1) return;

    this.perPage.set(Math.min(value, 1000));
    this.currentPage.set(1);
    this.refreshPage();
  }

  protected onGoToPageChange(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isInteger(value) || value < 1) return;

    this.currentPage.set(Math.min(value, this.totalPages()));
    this.refreshPage();
  }

  private refreshPage(): void {
    this.currentPage.set(Math.min(this.currentPage(), this.totalPages()));
    const start = (this.currentPage() - 1) * this.perPage();
    this.users.set(this.allUsers().slice(start, start + this.perPage()));
    this.savePagination();
  }

  private savePagination(): void {
    sessionStorage.setItem(this.pageStorageKey, String(this.currentPage()));
    sessionStorage.setItem(this.perPageStorageKey, String(this.perPage()));
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof HttpErrorResponse ? (error.error?.message ?? fallback) : fallback;
  }
}
