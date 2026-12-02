import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import type { User, UserRole, UpdateUserRequest } from '../../models';
import { ApiService } from '../../services/api.service';
import { ValidationService } from '../../services/validation.service';

@Component({
  selector: 'app-admin-users',
  template: `
    <section aria-labelledby="admin-title">
      <h1 id="admin-title">User Management</h1>

      @if (loading()) {
        <p role="status">Loading users...</p>
      } @else if (error()) {
        <p role="alert">{{ error() }}</p>
      } @else if (users().length) {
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
                        (click)="viewUser(user._id)"
                        [disabled]="loadingDetails()"
                      >
                        View
                      </button>

                      @if (pendingDeleteId() === user._id) {
                        <span>Delete {{ user.username }}?</span>
                        <button
                          type="button"
                          (click)="deleteUser(user)"
                          [disabled]="savingId() === user._id"
                        >
                          Confirm
                        </button>
                        <button type="button" (click)="pendingDeleteId.set(null)">Cancel</button>
                      } @else {
                        <button type="button" (click)="pendingDeleteId.set(user._id)">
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
        <p role="status">No user records are available.</p>
      }

      @if (allUsers().length) {
        <nav class="pagination" aria-label="User pagination">
          <button
            type="button"
            (click)="previousPage()"
            [disabled]="currentPage() === 1"
          >
            Previous
          </button>
          <span>Page {{ currentPage() }} of {{ totalPages() }}</span>
          <button
            type="button"
            (click)="nextPage()"
            [disabled]="currentPage() >= totalPages()"
          >
            Next
          </button>

          <label for="admin-custom-per-page">Users per page</label>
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
        </nav>
      }

      @if (loadingDetails()) {
        <p role="status">Loading user details...</p>
      }

      @if (detailsError()) {
        <p role="alert">{{ detailsError() }}</p>
      }

      @if (selectedUser(); as user) {
        <section class="user-details" aria-labelledby="details-title">
          <h2 id="details-title">User Details</h2>

          @if (editing()) {
            <form (submit)="saveUser($event, user)">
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
                <button type="submit" [disabled]="savingId() === user._id">
                  {{ savingId() === user._id ? 'Saving...' : 'Save changes' }}
                </button>
                <button type="button" (click)="cancelEdit()" [disabled]="savingId() === user._id">
                  Cancel
                </button>
              </div>
            </form>
          } @else {
            <dl>
              <dt>Username</dt>
              <dd>{{ user.username }}</dd>

              <dt>Email</dt>
              <dd>{{ user.email }}</dd>

              <dt>User ID</dt>
              <dd>{{ user._id }}</dd>

              <dt>Role</dt>
              <dd>{{ user.role }}</dd>
            </dl>

            <button type="button" (click)="startEdit(user)">Edit user</button>
          }

          <button type="button" (click)="closeDetails()" [disabled]="savingId() === user._id">
            Close details
          </button>
        </section>
      }

      <p role="status" aria-live="polite">{{ feedback() }}</p>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .table-wrap {
      max-width: 100%;
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      background: white;
    }

    th,
    td {
      padding: 0.75rem;
      border: 1px solid #d7e0ed;
      text-align: left;
    }

    select,
    button,
    input {
      min-height: 2.5rem;
      padding: 0.4rem 0.6rem;
      font: inherit;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }

    .user-details {
      margin-top: 1.5rem;
      padding: 1rem;
      border: 1px solid #d7e0ed;
      border-radius: 0.5rem;
    }

    .user-details form {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      max-width: 25rem;
    }

    dl {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: 0.75rem 1rem;
    }

    dt {
      font-weight: bold;
    }

    dd {
      margin: 0;
      overflow-wrap: anywhere;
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

    .pagination {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
      margin-block: 1.5rem;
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

  protected editing = signal(false);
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

  // Retrieve an individual user
  protected viewUser(userId: string): void {
    this.selectedUser.set(null);
    this.editing.set(false);
    this.detailsError.set('');
    this.loadingDetails.set(true);

    this.api.getUser(userId).subscribe({
      next: (response) => {
        this.selectedUser.set(response.user);
        this.loadingDetails.set(false);
      },
      error: (error: unknown) => {
        this.detailsError.set(this.errorMessage(error, 'Unable to load user details.'));
        this.loadingDetails.set(false);
      },
    });
  }

  // Open the edit form with the user's current username and email
  protected startEdit(user: User): void {
    this.editUsername.set(user.username);
    this.editEmail.set(user.email);
    this.editing.set(true);
    this.feedback.set('');
  }

  // Cancel editing
  protected cancelEdit(): void {
    this.editing.set(false);
    this.feedback.set('');
  }

  // Close individual user details
  protected closeDetails(): void {
    this.selectedUser.set(null);
    this.editing.set(false);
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
        this.selectedUser.set(updatedUser);
        this.editing.set(false);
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
