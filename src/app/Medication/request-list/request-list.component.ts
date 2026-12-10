import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { finalize, Subscription } from 'rxjs';
import { ContentService } from 'src/app/shared/services/content.service';
import { environment } from 'src/environments/environment';
import {
  getMedicalReportTypeId,
  getMedicalReportTypeName,
  getMedicalReportTypeOptions,
  resolveRequestType,
} from '../request-types';

@Component({
    selector: 'app-request-list',
    templateUrl: './request-list.component.html',
    styleUrls: ['./request-list.component.css'],
    standalone: false
})
export class RequestListComponent {
  rootUrl: any;
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;
  private medicalReportTypesLoaded = false;
  medicalReportTypesLoading = false;
  medicalReportTypeList: any[] = [];
  readonly getMedicalReportTypeId = getMedicalReportTypeId;
  filterMRN = '';
  filterPatientName = '';
  fromDate = '';
  toDate = '';
  statusId: string | number = '';
  selectedRequestType: number | string = '';
  selectedMedicalReportType: number | string = '';
  reqstTypeList: any[] = [];
  page = 1;
  itemsPerPage!: number;
  totalItems!: number;
  requestList: any[] = [];

  constructor(
    private toastrService: ToastrService,
    private spinner: NgxSpinnerService,
    private contentService: ContentService,
    private router: Router,
    private route: ActivatedRoute,
    private translate: TranslateService,
  ) { }

  get currentLang(): string {
    return this.translate.currentLang() || 'en';
  }

  get showMedicalReportTypeFilter(): boolean {
    const id = Number(this.selectedRequestType);
    const type = this.reqstTypeList.find(
      option => Number(option.requestTypeID ?? option.requestTypeId) === id
    );
    return resolveRequestType(type, id) === 'medicalreport';
  }

  ngOnInit(): void {
    this.rootUrl = environment.rootPathUrl;
    this.getReqstTypeList();

    this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.page = +params['page'] || 1;
      this.RequestList();
    });
  }

  getStatusColor(status: any): string {
    switch (status) {
      case 1:
        return 'orange';  // Yellow or Orange
      case 2:
        return 'green';
      case 3:
        return 'red';
      default:
        return 'black';  // Default color
    }
  }

  RequestList(): void {
    this.listRequest?.unsubscribe();
    this.spinner.show();

    const payload: any = {
      // Pagination controls page through the rows loaded by this request.
      pageNumber: 1,
      pageSize: 35000
    };

    if (this.filterMRN) payload.mrn = this.filterMRN;
    if (this.filterPatientName) payload.searchQuery = this.filterPatientName;
    if (this.fromDate) payload.fromDate = this.fromDate;
    if (this.toDate) payload.toDate = this.toDate;
    if (this.statusId) payload.statusId = this.statusId;
    if (this.selectedRequestType) payload.requestTypeId = this.selectedRequestType;
    if (this.showMedicalReportTypeFilter && this.selectedMedicalReportType !== '') {
      payload.medicalReportTypeId = this.selectedMedicalReportType;
    }

    this.listRequest = this.contentService.getRequestLists(payload).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.spinner.hide())
    ).subscribe({
      next: (res: any) => {
        this.requestList = res?.status || res?.isSuccess ? res.data || [] : [];
      },
      error: () => {
        this.requestList = [];
      }
    });
  }

  onPageChange(page: number): void {
    // Update query parameters for pagination
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: page },
      queryParamsHandling: 'merge',
    });
  }
  clearFilters(): void {
    this.filterMRN = '';
    this.filterPatientName = '';
    this.fromDate = '';
    this.toDate = '';
    this.statusId = '';
    this.selectedRequestType = '';
    this.selectedMedicalReportType = '';
    this.onFilterChange();
  }

  onRequestTypeFilterChange(type: number | string): void {
    this.selectedRequestType = type;
    this.selectedMedicalReportType = '';
    if (this.showMedicalReportTypeFilter) {
      this.loadMedicalReportTypes();
    }
    this.onFilterChange();
  }

  onFilterChange(): void {
    if (this.page > 1) {
      this.onPageChange(1);
      return;
    }

    this.RequestList();
  }

  getMedicalReportTypeName(type: any): string {
    return getMedicalReportTypeName(type, this.currentLang.startsWith('ar'));
  }

  private loadMedicalReportTypes(): void {
    if (this.medicalReportTypesLoaded || this.medicalReportTypesLoading) {
      return;
    }

    this.medicalReportTypesLoading = true;
    this.contentService.getMedicalReportTypes().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.medicalReportTypesLoading = false)
    ).subscribe({
      next: response => {
        const options = getMedicalReportTypeOptions(response);
        if (options) {
          this.medicalReportTypeList = options;
          this.medicalReportTypesLoaded = true;
        } else {
          this.showMedicalReportTypesError();
        }
      },
      error: () => this.showMedicalReportTypesError()
    });
  }

  private showMedicalReportTypesError(): void {
    if (this.showMedicalReportTypeFilter) {
      this.toastrService.error(this.translate.instant('MEDICAL_REPORT_TYPES_LOAD_FAILED'));
    }
  }

  getStatusText(statusId: number): string {
    switch (statusId) {
      case 1: return 'Pending';
      case 2: return 'Approved';
      case 3: return 'Rejected';
      case 4: return 'Other';
      default: return '--';
    }
  }

  getBadgeClass(statusId: number): string {
    switch (statusId) {
      case 1: return 'bg-warning text-dark';
      case 2: return 'bg-success text-white';
      case 3: return 'bg-danger text-white';
      case 4: return 'bg-primary text-white';
      default: return 'bg-secondary text-white';
    }
  }

  getReqstTypeList(): void {
    const mrn = localStorage.getItem('mrn') || '';
    this.contentService.getRequestType(mrn).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(response => {
        if (response?.status || response?.isSuccess) {
          const data = response.data ?? [];
          this.reqstTypeList = Array.isArray(data) ? data : data.items ?? [];
        }
      });
  }

}



