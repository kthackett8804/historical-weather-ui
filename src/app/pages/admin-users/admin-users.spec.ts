import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ApiService } from '../../services/api.service';
import { AdminUsers } from './admin-users';

describe('AdminUsers', () => {
  let apiServiceSpy: {
    getUsers: ReturnType<typeof vi.fn>;
    getUser: ReturnType<typeof vi.fn>;
    updateUser: ReturnType<typeof vi.fn>;
    updateUserRole: ReturnType<typeof vi.fn>;
    deleteUser: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    sessionStorage.clear();
    apiServiceSpy = {
      getUsers: vi.fn().mockReturnValue(
        of({
          users: [
            { _id: 'user-1', username: 'weather-user', email: 'user@example.com', role: 'user' },
          ],
        }),
      ),
      getUser: vi.fn().mockReturnValue(
        of({
          user: {
            _id: 'user-1',
            username: 'weather-user',
            email: 'user@example.com',
            role: 'user',
          },
        }),
      ),
      updateUser: vi.fn().mockReturnValue(of({ message: 'User details updated successfully' })),
      updateUserRole: vi.fn().mockReturnValue(of({ message: 'User role updated successfully' })),
      deleteUser: vi.fn().mockReturnValue(of({ message: 'User deleted successfully' })),
    };

    await TestBed.configureTestingModule({
      imports: [AdminUsers],
      providers: [{ provide: ApiService, useValue: apiServiceSpy }],
    }).compileComponents();
  });

  it('loads user records from the admin endpoint', () => {
    const fixture = TestBed.createComponent(AdminUsers);
    fixture.detectChanges();

    expect(apiServiceSpy.getUsers).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('weather-user');
    expect(fixture.nativeElement.textContent).toContain('user@example.com');
  });

  it('restores the saved page and page size for this tab', () => {
    const users = Array.from({ length: 12 }, (_, index) => ({
      _id: `user-${index + 1}`,
      username: `weather-user-${index + 1}`,
      email: `user${index + 1}@example.com`,
      role: 'user',
    }));
    apiServiceSpy.getUsers.mockReturnValue(of({ users }));
    sessionStorage.setItem('admin-users-page', '2');
    sessionStorage.setItem('admin-users-per-page', '5');

    const fixture = TestBed.createComponent(AdminUsers);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Page 2 of 3');
    const tableText = fixture.nativeElement.querySelector('tbody')?.textContent ?? '';
    expect(tableText).toContain('weather-user-6');
    expect(tableText).toContain('weather-user-10');
    expect(tableText).not.toContain('weather-user-5');

    const nextPage = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === 'Next');
    nextPage?.click();
    fixture.detectChanges();

    expect(sessionStorage.getItem('admin-users-page')).toBe('3');
  });

  it('updates a user role through the admin endpoint', () => {
    const fixture = TestBed.createComponent(AdminUsers);
    fixture.detectChanges();

    const role = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    role.value = 'admin';
    role.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(apiServiceSpy.updateUserRole).toHaveBeenCalledWith('user-1', { role: 'admin' });
    expect(fixture.nativeElement.textContent).toContain('User role updated.');
  });

  it('opens the editor directly and saves updated user details', () => {
    const fixture = TestBed.createComponent(AdminUsers);
    fixture.detectChanges();

    const editButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === 'Edit');
    expect(editButton).toBeTruthy();
    editButton?.click();
    fixture.detectChanges();

    const username = fixture.nativeElement.querySelector('#edit-username') as HTMLInputElement;
    const email = fixture.nativeElement.querySelector('#edit-email') as HTMLInputElement;
    expect(username).toBeTruthy();
    expect(apiServiceSpy.getUser).toHaveBeenCalledWith('user-1');
    expect(fixture.nativeElement.textContent).not.toContain('User Details');
    expect(
      fixture.nativeElement.querySelector('.editor-form button[type="submit"]')?.textContent,
    ).toContain('Submit');

    username.value = 'forecast-fan';
    username.dispatchEvent(new Event('input'));
    email.value = 'fan@example.com';
    email.dispatchEvent(new Event('input'));
    (fixture.nativeElement.querySelector('.editor-form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(apiServiceSpy.updateUser).toHaveBeenCalledWith('user-1', {
      username: 'forecast-fan',
      email: 'fan@example.com',
    });
    expect(fixture.nativeElement.textContent).toContain('User details updated.');
    expect(fixture.nativeElement.textContent).toContain('forecast-fan');
    expect(fixture.nativeElement.textContent).toContain('fan@example.com');
  });

  it('requires confirmation before deleting a user and then removes the record', () => {
    const fixture = TestBed.createComponent(AdminUsers);
    fixture.detectChanges();

    const deleteButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === 'Delete');
    deleteButton?.click();
    fixture.detectChanges();
    expect(apiServiceSpy.deleteUser).not.toHaveBeenCalled();

    const confirmButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === 'Confirm');
    confirmButton?.click();
    fixture.detectChanges();
    expect(apiServiceSpy.deleteUser).toHaveBeenCalledWith('user-1');
    expect(fixture.nativeElement.textContent).not.toContain('weather-user');
  });

  it('allows custom user page sizes and direct page jumps', () => {
    const users = Array.from({ length: 12 }, (_, index) => ({
      _id: `user-${index + 1}`,
      username: `weather-user-${index + 1}`,
      email: `user${index + 1}@example.com`,
      role: 'user',
    }));
    apiServiceSpy.getUsers.mockReturnValue(of({ users }));

    const fixture = TestBed.createComponent(AdminUsers);
    fixture.detectChanges();

    const customPerPage = fixture.nativeElement.querySelector('#admin-custom-per-page') as HTMLInputElement;
    customPerPage.value = '5';
    customPerPage.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('weather-user-5');
    expect(fixture.nativeElement.textContent).not.toContain('weather-user-6');

    const pageInput = fixture.nativeElement.querySelector('#admin-go-to-page') as HTMLInputElement;
    pageInput.value = '3';
    pageInput.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const tableText = fixture.nativeElement.querySelector('tbody')?.textContent ?? '';
    expect(tableText).toContain('weather-user-11');
    expect(tableText).toContain('weather-user-12');
    expect(tableText).not.toContain('weather-user-6');
  });
});
