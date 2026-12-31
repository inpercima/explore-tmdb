import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
  });

  it('should create', async () => {
    await fixture.whenStable();
    expect(component).toBeTruthy();
  });

  it('clears both matches and the no-results message when the filter is emptied', () => {
    component.loading = true;
    component.list = {
      name: 'Test list',
      description: '',
      items: [{ title: 'Matrix', original_title: 'Matrix', release_date: '', cast: [], comment: '' }],
    };
    fixture.detectChanges();
    const view = fixture.nativeElement as HTMLElement;
    vi.useFakeTimers();
    try {
      const search = (term: string): void => {
        component.filterForm.controls.filter.setValue(term);
        vi.advanceTimersByTime(1000);
        fixture.detectChanges();
      };

      search('matrix');
      expect(view.querySelector('mat-list-item')).toBeTruthy();
      search('zz');
      expect(view.querySelector('mat-list-item')).toBeTruthy();
      search('');
      expect(view.querySelector('mat-list-item')).toBeNull();
      expect(view.textContent).not.toContain('No entry found.');

      search('unknown');
      expect(view.textContent).toContain('No entry found.');
      search('');
      expect(view.textContent).not.toContain('No entry found.');
    } finally {
      vi.useRealTimers();
    }
  });
});
