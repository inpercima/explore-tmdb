import { AsyncPipe } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatOptionModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { EMPTY, Observable, of } from 'rxjs';
import {
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  startWith,
  switchMap,
} from 'rxjs/operators';
import { Item } from './item.model';
import { OPTIONS } from './list.config';
import { List } from './list.model';
import { ListService } from './list.service';
import { Option } from './option.model';
import { Query } from './query.model';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.html',
  imports: [
    AsyncPipe,
    MatAutocompleteModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatListModule,
    MatOptionModule,
    MatProgressBarModule,
    ReactiveFormsModule,
  ],
})
export class Dashboard implements OnInit {
  private fb = inject(NonNullableFormBuilder);
  private listService = inject(ListService);
  private cdr = inject(ChangeDetectorRef);

  loading = false;

  filteredOptions$: Observable<Option[]> = EMPTY;
  list: List | undefined;
  items$: Observable<Item[]> = EMPTY;

  listForm = this.fb.group({
    listId: ['', Validators.required],
    language: ['de', Validators.required],
  });

  filterForm = this.fb.group({
    filter: '',
  });

  ngOnInit(): void {
    this.filteredOptions$ =
      this.listForm.get('listId')?.valueChanges.pipe(
        startWith(''),
        map((value) => this.optionsFilter(value)),
      ) ?? EMPTY;

    this.items$ =
      this.filterForm.get('filter')?.valueChanges.pipe(
        debounceTime(1000),
        filter((term) => term.length >= 3 || !term.length),
        distinctUntilChanged(),
        switchMap((term) => (term ? of(this.itemFilter(term)) : EMPTY)),
      ) ?? EMPTY;
  }

  onSubmit(): void {
    this.loading = true;
    this.list = undefined;
    this.listService.list(this.listForm.value as Query).subscribe((list) => {
      this.list = list;
      // The app is zoneless, so mark the view for check once the response arrives.
      this.cdr.markForCheck();
    });
  }

  private optionsFilter(term: string): Option[] {
    return OPTIONS.filter((option) => option.id.toLowerCase().includes(term.toLowerCase()));
  }

  private itemFilter(term: string): Item[] {
    return (
      this.list?.items.filter((item) => item.title.toLowerCase().includes(term.toLowerCase())) ?? []
    );
  }
}
