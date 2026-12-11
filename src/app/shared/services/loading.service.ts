import { Injectable } from '@angular/core';
import { NgxSpinnerService } from 'ngx-spinner';
import { BehaviorSubject, combineLatest, map, distinctUntilChanged } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly pendingRequests = new BehaviorSubject(0);
  private readonly manualLoading = new BehaviorSubject(false);

  readonly loading$ = combineLatest([this.pendingRequests, this.manualLoading]).pipe(
    map(([pending, manual]) => pending > 0 || manual),
    distinctUntilChanged()
  );

  constructor(spinner: NgxSpinnerService) {
    spinner.getSpinner('primary').subscribe(state => this.manualLoading.next(state.show));
  }

  startRequest(): void {
    this.pendingRequests.next(this.pendingRequests.value + 1);
  }

  finishRequest(): void {
    this.pendingRequests.next(Math.max(0, this.pendingRequests.value - 1));
  }
}
