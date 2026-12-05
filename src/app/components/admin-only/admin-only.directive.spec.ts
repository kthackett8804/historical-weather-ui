import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { ApiAuthService } from '../../services/api-auth.service';
import { AdminOnlyDirective } from './admin-only.directive';

@Component({
  imports: [AdminOnlyDirective],
  template: '<button *appAdminOnly>Delete</button>',
})
class TestHost {}

describe('AdminOnlyDirective', () => {
  it('renders its content only while the current user is an admin', async () => {
    const isAdmin$ = new BehaviorSubject(false);
    await TestBed.configureTestingModule({
      imports: [TestHost],
      providers: [{ provide: ApiAuthService, useValue: { isAdmin$ } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button')).toBeNull();

    isAdmin$.next(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button')?.textContent).toContain('Delete');

    isAdmin$.next(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
});
