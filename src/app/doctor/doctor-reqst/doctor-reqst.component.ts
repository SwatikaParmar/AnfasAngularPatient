import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { finalize, Subscription } from 'rxjs';
import {
  getMedicalReportTypeId,
  getMedicalReportTypeName,
  getMedicalReportTypeOptions,
  resolveRequestType,
} from 'src/app/Medication/request-types';
import { ContentService } from 'src/app/shared/services/content.service';
import { environment } from 'src/environments/environment';

@Component({
    selector: 'app-doctor-reqst',
    templateUrl: './doctor-reqst.component.html',
    styleUrls: ['./doctor-reqst.component.css'],
    standalone: false
})
export class DoctorReqstComponent {
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;
  private medicalReportTypesLoaded = false;
  page = 1;
  itemsPerPage = 350000;
  totalItems = 0;
  requestList: any[] = [];
  rootUrl: any;
  filterMRN = '';
  filterPatientName = '';
  fromDate = '';
  toDate = '';
  statusId: number | string = '';
  reqstType: any;
  reqstTypeList: any[] = [];
  selectedRequestType: number | string = '';
  selectedMedicalReportType: number | string = '';
  medicalReportTypesLoading = false;
  medicalReportTypeList: any[] = [];
  readonly getMedicalReportTypeId = getMedicalReportTypeId;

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
      // The table paginates the rows returned by this request.
      pageNumber: 1,
      pageSize: this.itemsPerPage,
      code: localStorage.getItem('loginId')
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

    this.listRequest = this.contentService.getRequestList(payload).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.spinner.hide())
    ).subscribe({
      next: (response: any) => {
        const data = response?.status || response?.isSuccess ? response.data : undefined;
        this.requestList = Array.isArray(data) ? data : data?.items ?? [];
        this.totalItems = this.requestList.length;
      },
      error: () => {
        this.requestList = [];
        this.totalItems = 0;
        this.toastrService.error('Failed to load request list');
      }
    });
  }

  onPageChange(page: number): void {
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
    if (this.toDate && this.fromDate > this.toDate) {
      this.toDate = '';
    }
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

  getReqstTypeList(): void {
    const code = localStorage.getItem('loginId') || '';
    this.contentService.getRequestTypeDoctor(code).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(response => {
        if (response?.status || response?.isSuccess) {
          const data = response.data ?? [];
          this.reqstTypeList = Array.isArray(data) ? data : data.items ?? [];
        }
      });
  }
}



